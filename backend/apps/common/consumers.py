from urllib.parse import parse_qs

from channels.generic.websocket import AsyncJsonWebsocketConsumer

from apps.common.realtime import ADMIN_GROUP
from apps.common.ws_auth import consume_ticket


class AdminEventsConsumer(AsyncJsonWebsocketConsumer):
    """One admin notification stream, shared by every connected staff member."""

    async def connect(self) -> None:
        query = parse_qs((self.scope.get("query_string") or b"").decode())
        ticket = query.get("ticket", [""])[0]
        allowed = await self._authorize(ticket)
        if not allowed:
            await self.close(code=4401)
            return
        await self.channel_layer.group_add(ADMIN_GROUP, self.channel_name)
        await self.accept()

    async def disconnect(self, code: int) -> None:
        await self.channel_layer.group_discard(ADMIN_GROUP, self.channel_name)

    async def admin_event(self, event: dict) -> None:
        """Relay a `group_send` payload (apps.common.realtime.publish_event) to this socket as JSON."""
        await self.send_json({k: v for k, v in event.items() if k != "type"})

    @staticmethod
    async def _authorize(ticket: str) -> bool:
        from asgiref.sync import sync_to_async

        from apps.accounts.models import User
        from apps.rbac.services.access import is_admin_staff

        user_id = await sync_to_async(consume_ticket)(ticket)
        if user_id is None:
            return False
        user = await sync_to_async(User.objects.filter(pk=user_id).first)()
        return bool(user) and await sync_to_async(is_admin_staff)(user)
