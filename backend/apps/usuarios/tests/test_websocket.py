from channels.db import database_sync_to_async
from channels.routing import URLRouter
from channels.testing import WebsocketCommunicator
from django.contrib.auth import get_user_model
from django.test import TransactionTestCase, override_settings

from apps.usuarios.models import PosicionUsuario
from apps.usuarios.routing import websocket_urlpatterns

User = get_user_model()

IN_MEMORY_LAYER = {
    "default": {"BACKEND": "channels.layers.InMemoryChannelLayer"}
}


@override_settings(CHANNEL_LAYERS=IN_MEMORY_LAYER)
class PosicionConsumerTests(TransactionTestCase):
    reset_sequences = True

    def setUp(self):
        self.user = User.objects.create_user(
            username="ws-user",
            email="ws@uagrm.edu.bo",
            password="clave-ws-123",
            first_name="Usuario",
            last_name="WebSocket",
        )

    async def test_recibe_y_difunde_posicion(self):
        communicator = WebsocketCommunicator(
            URLRouter(websocket_urlpatterns), "/ws/posiciones/"
        )
        communicator.scope["user"] = self.user
        connected, _ = await communicator.connect()
        self.assertTrue(connected)

        inicial = await communicator.receive_json_from()
        self.assertEqual(inicial["type"], "posiciones")

        await communicator.send_json_to(
            {"type": "posicion", "lat": -17.7773, "lng": -63.1917, "precision_m": 8}
        )
        mensaje = await communicator.receive_json_from()
        self.assertEqual(mensaje["type"], "posicion")
        self.assertEqual(mensaje["nombre"], "Usuario WebSocket")
        self.assertAlmostEqual(mensaje["lat"], -17.7773)

        posicion = await database_sync_to_async(PosicionUsuario.objects.get)(
            usuario=self.user
        )
        self.assertAlmostEqual(posicion.geom.y, -17.7773, places=4)
        self.assertTrue(posicion.compartiendo)

        await communicator.disconnect()

    async def test_rechaza_usuario_anonimo(self):
        communicator = WebsocketCommunicator(
            URLRouter(websocket_urlpatterns), "/ws/posiciones/"
        )
        connected, _ = await communicator.connect()
        self.assertFalse(connected)
        await communicator.disconnect()
