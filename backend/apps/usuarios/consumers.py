"""Consumer WebSocket de posiciones en vivo.

Autenticación: cookie de sesión de Django (el login de la SPA también inicia
sesión). Cada usuario autenticado comparte su posición y recibe la de los demás
usuarios que estén compartiendo en ese momento.
"""

from __future__ import annotations

import math
import time

from channels.db import database_sync_to_async
from channels.generic.websocket import AsyncJsonWebsocketConsumer
from django.contrib.gis.geos import Point
from django.utils import timezone

GROUP_NAME = "posiciones_usuarios"


class PosicionConsumer(AsyncJsonWebsocketConsumer):
    group_name = GROUP_NAME

    async def connect(self):
        self.user = self.scope.get("user")
        if not self.user or not getattr(self.user, "is_authenticated", False):
            await self.close(code=4401)
            return

        await self.channel_layer.group_add(self.group_name, self.channel_name)
        self._joined = True
        await self.accept()
        self._last_update = 0.0
        await self.send_json(
            {
                "type": "posiciones",
                "posiciones": await self._posiciones_actuales(),
            }
        )

    async def disconnect(self, code):
        if not getattr(self, "_joined", False):
            return
        await self.channel_layer.group_discard(
            self.group_name, self.channel_name
        )
        await self._marcar_no_comparte()
        await self.channel_layer.group_send(
            self.group_name,
            {"type": "posicion_removida", "usuario_id": self.user.id},
        )

    async def receive_json(self, content, **kwargs):
        if content.get("type") not in (None, "posicion"):
            return

        try:
            lat = float(content["lat"])
            lng = float(content["lng"])
        except (KeyError, TypeError, ValueError):
            await self._error("Coordenadas inválidas.")
            return

        if not (math.isfinite(lat) and math.isfinite(lng)):
            await self._error("Coordenadas inválidas.")
            return
        if not (-90 <= lat <= 90 and -180 <= lng <= 180):
            await self._error("Coordenadas fuera de rango.")
            return

        now = time.monotonic()
        if now - self._last_update < 1.0:
            return
        self._last_update = now

        precision = content.get("precision_m")
        try:
            precision = float(precision) if precision is not None else None
        except (TypeError, ValueError):
            precision = None
        if precision is not None:
            precision = max(0.0, min(precision, 10_000.0))

        await self._guardar(lat, lng, precision)
        payload = {
            "usuario_id": self.user.id,
            "nombre": self.user.get_full_name() or self.user.username,
            "lat": lat,
            "lng": lng,
            "precision_m": precision,
            "actualizado_en": timezone.now().isoformat(),
        }
        await self.channel_layer.group_send(
            self.group_name,
            {"type": "posicion_actualizada", "payload": payload},
        )

    async def posicion_actualizada(self, event):
        await self.send_json({"type": "posicion", **event["payload"]})

    async def posicion_removida(self, event):
        await self.send_json(
            {"type": "posicion_removida", "usuario_id": event["usuario_id"]}
        )

    async def _error(self, message: str):
        await self.send_json({"type": "error", "detail": message})

    @database_sync_to_async
    def _guardar(self, lat: float, lng: float, precision: float | None):
        from .models import PosicionUsuario

        PosicionUsuario.objects.update_or_create(
            usuario=self.user,
            defaults={
                "geom": Point(lng, lat, srid=4326),
                "precision_m": precision,
                "compartiendo": True,
            },
        )

    @database_sync_to_async
    def _marcar_no_comparte(self):
        from .models import PosicionUsuario

        PosicionUsuario.objects.filter(usuario=self.user).update(
            compartiendo=False
        )

    @database_sync_to_async
    def _posiciones_actuales(self) -> list[dict]:
        from .models import PosicionUsuario

        return [
            {
                "usuario_id": posicion.usuario_id,
                "nombre": (
                    posicion.usuario.get_full_name()
                    or posicion.usuario.username
                ),
                "lat": posicion.geom.y,
                "lng": posicion.geom.x,
                "precision_m": (
                    float(posicion.precision_m)
                    if posicion.precision_m is not None
                    else None
                ),
                "actualizado_en": posicion.actualizado_en.isoformat(),
            }
            for posicion in PosicionUsuario.objects.filter(
                compartiendo=True
            ).select_related("usuario")
        ]
