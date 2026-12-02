"""Modelo espacial base del SIG universitario.

Toda la geometría se almacena en WGS84 (EPSG:4326). El campo `geom` acepta
puntos, líneas y polígonos, de modo que una misma tabla puede representar
cualquiera de las capas del proyecto (kioscos, canchas, rutas, edificios…).
"""

from django.contrib.gis.db import models


class Lugar(models.Model):
    nombre = models.CharField("nombre", max_length=150)
    capa = models.CharField(
        "capa",
        max_length=80,
        db_index=True,
        help_text="Capa temática o número de capa asignado (1-22).",
    )
    grupo = models.CharField(
        "grupo",
        max_length=10,
        default="G18",
        db_index=True,
        help_text="Grupo responsable de la capa (p. ej. G18).",
    )
    descripcion = models.TextField("descripción", blank=True)
    geom = models.GeometryField("geometría", srid=4326, dim=2)
    activo = models.BooleanField("activo", default=True)
    creado_en = models.DateTimeField("creado en", auto_now_add=True)
    actualizado_en = models.DateTimeField("actualizado en", auto_now=True)

    class Meta:
        verbose_name = "lugar"
        verbose_name_plural = "lugares"
        ordering = ["nombre"]

    def __str__(self) -> str:
        return self.nombre

    @property
    def tipo_geometria(self) -> str:
        """Punto, línea o polígono, según la geometría almacenada."""
        return self.geom.geom_type if self.geom else "sin geometría"

    @property
    def area_m2(self) -> float | None:
        """Superficie en m² (solo polígonos).

        Se reproyecta a UTM 20S (EPSG:32720), la zona de Santa Cruz, porque
        calcular el área directamente en grados (WGS84) no tiene sentido métrico.
        """
        if not self.geom or self.geom.geom_type != "Polygon":
            return None
        return round(self.geom.transform(32720, clone=True).area, 2)
