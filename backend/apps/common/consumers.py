import asyncio
import contextlib
import time
from typing import Any
from urllib.parse import parse_qs

from channels.db import database_sync_to_async
from channels.generic.websocket import AsyncJsonWebsocketConsumer

from apps.common.realtime import ADMIN_GROUP
from apps.common.ws_auth import consume_ticket

UNAUTHORIZED = 4401
SNAPSHOT_SECONDS = 20  # also keeps the connection busy: proxies and the CDN drop sockets that stay silent for a minute
REFRESH_MIN_SECONDS = 1


class AdminEventsConsumer(AsyncJsonWebsocketConsumer):
    """The admin panel's single live channel: events as they happen plus a regular snapshot of every live number.

    The client may ask for a fresh snapshot with `{"action": "refresh"}` (after the staff member handled something).
    """

    user_id: int | None = None
    ticker: asyncio.Task | None = None
    last_refresh = 0.0

    async def connect(self) -> None:
        query = parse_qs((self.scope.get("query_string") or b"").decode())
        self.user_id = await database_sync_to_async(consume_ticket)(query.get("ticket", [""])[0])
        snapshot = await self._snapshot()
        if snapshot is None:
            await self.close(code=UNAUTHORIZED)
            return
        await self.channel_layer.group_add(ADMIN_GROUP, self.channel_name)
        await self.accept()
        await self.send_json(snapshot)
        self.ticker = asyncio.create_task(self._push_snapshots())

    async def disconnect(self, code: int) -> None:
        if self.ticker is not None:
            self.ticker.cancel()
            with contextlib.suppress(asyncio.CancelledError):
                await self.ticker
        await self.channel_layer.group_discard(ADMIN_GROUP, self.channel_name)

    async def receive_json(self, content: Any, **kwargs: Any) -> None:
        now = time.monotonic()
        if not isinstance(content, dict) or content.get("action") != "refresh" or now - self.last_refresh < REFRESH_MIN_SECONDS:
            return
        self.last_refresh = now
        await self._send_snapshot()

    async def admin_event(self, event: dict) -> None:
        """Relay a `group_send` payload (apps.common.realtime.publish_event) to this socket, if its user may see that section."""
        from apps.common.live import may_receive

        if self.user_id is None or not await database_sync_to_async(may_receive)(self.user_id, event["key"]):
            return
        await self.send_json({**event, "type": "event"})

    async def _snapshot(self) -> dict[str, Any] | None:
        from apps.common.live import live_snapshot

        return await database_sync_to_async(live_snapshot)(self.user_id) if self.user_id is not None else None

    async def _send_snapshot(self) -> None:
        """Send the live numbers; a staff member who lost access meanwhile is disconnected."""
        snapshot = await self._snapshot()
        if snapshot is None:
            await self.close(code=UNAUTHORIZED)
        else:
            await self.send_json(snapshot)

    async def _push_snapshots(self) -> None:
        while True:
            await asyncio.sleep(SNAPSHOT_SECONDS)
            await self._send_snapshot()
