"""Capa HTTP del núcleo. Las vistas solo orquestan selector + respuesta."""

from rest_framework import status
from rest_framework.decorators import (
    api_view,
    authentication_classes,
    permission_classes,
)
from rest_framework.permissions import AllowAny
from rest_framework.request import Request
from rest_framework.response import Response

from . import selectors


@api_view(["GET"])
@authentication_classes([])
@permission_classes([AllowAny])
def health_check(request: Request) -> Response:
    """`GET /api/health/` — estado del servicio, PostgreSQL y PostGIS.

    Responde 200 si todo está operativo y 503 si algo está degradado.
    """
    report = selectors.health_snapshot()
    http_status = (
        status.HTTP_200_OK
        if report["status"] == "ok"
        else status.HTTP_503_SERVICE_UNAVAILABLE
    )
    return Response(report, status=http_status)
