from channels_redis.core import RedisChannelLayer

from config.settings import base


def test_idle_live_sockets_outlast_the_blocking_read() -> None:
    """Redis must be allowed to stay silent longer than one blocking read, or idle panel sockets are dropped."""
    layer = RedisChannelLayer(**base.CHANNEL_LAYERS["default"]["CONFIG"])
    timeout = layer.create_pool(0).connection_kwargs["socket_timeout"]
    assert timeout > layer.brpop_timeout
