from typing import Any

from rest_framework.renderers import JSONRenderer

from apps.common import messages


class EnvelopeRenderer(JSONRenderer):
    """Wrap every response as {success, message, data, errors}."""

    def render(self, data: Any, accepted_media_type=None, renderer_context=None) -> bytes:
        response = (renderer_context or {}).get("response")
        if response is None or (isinstance(data, dict) and {"success", "message"} <= data.keys()):
            return super().render(data, accepted_media_type, renderer_context)
        success = response.status_code < 400
        payload = {
            "success": success,
            "message": messages.OK if success else messages.SERVER_ERROR,
            "data": data if success else None,
            "errors": None if success else data,
        }
        return super().render(payload, accepted_media_type, renderer_context)
