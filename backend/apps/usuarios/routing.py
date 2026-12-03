from django.urls import re_path

from .consumers import PosicionConsumer

websocket_urlpatterns = [
    re_path(r"^ws/posiciones/$", PosicionConsumer.as_asgi()),
]
