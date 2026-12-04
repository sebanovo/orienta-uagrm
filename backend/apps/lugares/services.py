"""Services del SIG: casos de uso de escritura."""

from __future__ import annotations

import json
import re
from dataclasses import dataclass, field

from django.contrib.gis.gdal import GDALException
from django.contrib.gis.geos import GEOSException, GEOSGeometry
from django.db import transaction

from .models import Capa, CategoriaLugar, ElementoMapa

FUENTE_GEOJSON = "GeoJSON"
MAX_ELEMENTOS = 5_000
_CLAVES_NOMBRE = ("nombre", "name", "NOMBRE", "Name", "NAME")
_EPSG = re.compile(r"EPSG:+(\d+)", re.IGNORECASE)
_CATEGORIAS = set(CategoriaLugar.values)


class GeoJSONInvalido(Exception):
    """El archivo no es un GeoJSON que se pueda importar."""


@dataclass
class ResultadoImportacion:
    creados: int = 0
    reemplazados: int = 0
    omitidos: list[str] = field(default_factory=list)


def _srid_del_archivo(datos: dict) -> int:
    """SRID declarado en `crs` (GeoJSON antiguo); por defecto WGS84."""
    nombre = ((datos.get("crs") or {}).get("properties") or {}).get("name", "")
    if not nombre or "CRS84" in nombre.upper():
        return 4326
    coincidencia = _EPSG.search(nombre)
    if not coincidencia:
        raise GeoJSONInvalido(f"Sistema de coordenadas no reconocido: {nombre}.")
    return int(coincidencia.group(1))


def _features(datos: dict) -> list[dict]:
    tipo = datos.get("type")
    if tipo == "FeatureCollection":
        return datos.get("features") or []
    if tipo == "Feature":
        return [datos]
    if tipo:  # geometría suelta
        return [{"type": "Feature", "geometry": datos, "properties": {}}]
    raise GeoJSONInvalido("Falta el campo 'type': no parece un GeoJSON.")


def _geometria(geometria: dict, srid: int) -> GEOSGeometry:
    geom = GEOSGeometry(json.dumps(geometria), srid=srid)
    if srid != 4326:
        geom.transform(4326)
    if geom.empty:
        raise ValueError("geometría vacía")
    xmin, ymin, xmax, ymax = geom.extent
    if not (-180 <= xmin <= xmax <= 180 and -90 <= ymin <= ymax <= 90):
        raise ValueError("coordenadas fuera de WGS84 (¿falta declarar el CRS?)")
    if not geom.valid:
        geom = geom.buffer(0) if geom.geom_type.endswith("Polygon") else geom
        if not geom.valid:
            raise ValueError("geometría inválida")
    return geom


@transaction.atomic
def importar_geojson(
    *, capa: Capa, contenido: bytes, reemplazar: bool = False
) -> ResultadoImportacion:
    """Crea elementos de la capa a partir de un GeoJSON.

    Las geometrías se guardan en WGS84 (EPSG:4326); si el archivo declara otro
    CRS (p. ej. EPSG:32720) se reproyectan. Con `reemplazar` se borran antes
    los elementos de la capa que vinieron de un GeoJSON (no los de OSM).
    """
    try:
        datos = json.loads(contenido.decode("utf-8-sig"))
    except (UnicodeDecodeError, json.JSONDecodeError) as error:
        raise GeoJSONInvalido(f"El archivo no es JSON válido: {error}.") from error
    if not isinstance(datos, dict):
        raise GeoJSONInvalido("El GeoJSON debe ser un objeto.")

    srid = _srid_del_archivo(datos)
    features = _features(datos)
    if not features:
        raise GeoJSONInvalido("El archivo no tiene elementos.")
    if len(features) > MAX_ELEMENTOS:
        raise GeoJSONInvalido(f"Máximo {MAX_ELEMENTOS} elementos por archivo.")

    resultado = ResultadoImportacion()
    nuevos: list[ElementoMapa] = []
    for indice, feature in enumerate(features, start=1):
        propiedades = (feature or {}).get("properties") or {}
        nombre = next(
            (str(propiedades[k]) for k in _CLAVES_NOMBRE if propiedades.get(k)), ""
        )[:180]
        etiqueta = nombre or f"elemento {indice}"
        try:
            geom = _geometria((feature or {}).get("geometry") or {}, srid)
        except (GEOSException, GDALException, ValueError, TypeError) as error:
            resultado.omitidos.append(f"{etiqueta}: {error}")
            continue
        categoria = str(propiedades.get("categoria", "")).lower()
        nuevos.append(
            ElementoMapa(
                nombre=nombre,
                categoria=categoria if categoria in _CATEGORIAS else CategoriaLugar.OTRO,
                descripcion=str(propiedades.get("descripcion", ""))[:2_000],
                capa=capa,
                geom=geom,
                propiedades=propiedades,
                fuente=FUENTE_GEOJSON,
            )
        )

    if not nuevos:
        raise GeoJSONInvalido(
            "Ningún elemento tiene una geometría válida. "
            + "; ".join(resultado.omitidos[:3])
        )

    if reemplazar:
        resultado.reemplazados, _ = ElementoMapa.objects.filter(
            capa=capa, fuente=FUENTE_GEOJSON
        ).delete()
    ElementoMapa.objects.bulk_create(nuevos)
    resultado.creados = len(nuevos)
    return resultado
