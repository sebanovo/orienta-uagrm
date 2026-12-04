"""Selectors del SIG: consultas de lectura y serialización GeoJSON.

El visor consume un único payload (`/api/mapa/`) con capas, elementos,
posiciones, zonas, rutas y experiencias; así el frontend carga el mapa una sola
vez y filtra en el cliente (264 edificios es un volumen pequeño).
"""

from __future__ import annotations

import json
from collections import Counter

from django.conf import settings
from django.contrib.gis.geos import LineString, Point
from django.db.models import Count, Q
from django.templatetags.static import static

from .clients import RuteoNoDisponible, ruta_peatonal_osrm
from .models import (
    Capa,
    ElementoMapa,
    MapaBase,
    Modelo3D,
    Posicion,
    Recorrido360,
    Ruta,
    ZonaMonitoreo,
)


def _estilo(capa: Capa | None) -> dict:
    estilo = capa.estilo if capa else None
    return {
        "color": estilo.color if estilo else (capa.color if capa else "#2563eb"),
        "color_relleno": (
            estilo.color_relleno
            if estilo
            else (capa.color if capa else "#2563eb")
        ),
        "opacidad": float(estilo.opacidad) if estilo else 0.20,
        "grosor": estilo.grosor if estilo else 2,
        "patron": estilo.patron if estilo else "solid",
        "icono": estilo.icono if estilo else "map-pin",
    }


def serializar_capa(capa: Capa) -> dict:
    return {
        "id": capa.id,
        "codigo": capa.codigo,
        "nombre": capa.nombre,
        "slug": capa.slug,
        "descripcion": capa.descripcion,
        "tipo_geometria": capa.tipo_geometria,
        "color": capa.color,
        "icono": capa.icono,
        "grupo": capa.grupo,
        "total": getattr(capa, "total_elementos", 0),
        "estilo": _estilo(capa),
    }


def capas_publicas():
    return (
        Capa.objects.filter(activa=True, publica=True)
        .select_related("estilo")
        .annotate(
            # Puntos fijos incluidos; distinct evita multiplicar por el doble join.
            total_elementos=Count(
                "elementos", filter=Q(elementos__activo=True), distinct=True
            )
            + Count(
                "posiciones", filter=Q(posiciones__activa=True), distinct=True
            )
        )
        .order_by("orden", "codigo")
    )


def elementos_activos():
    return (
        ElementoMapa.objects.filter(activo=True)
        .select_related("capa", "capa__estilo", "estilo")
        .order_by("nombre")
    )


def _geometria(geom) -> dict:
    return json.loads(geom.geojson)


def url_estatica(ruta: str) -> str:
    """Convierte una ruta relativa de static en URL pública.

    En desarrollo devuelve `/static/...`; en producción WhiteNoise devuelve la
    URL con hash del manifiesto. Las rutas absolutas o URLs externas se dejan
    intactas.
    """
    if not ruta:
        return ""
    if ruta.startswith(("http://", "https://", "/")):
        return ruta
    return static(ruta)


def url_media(archivo) -> str:
    """URL pública de un archivo subido a MEDIA_ROOT (p. ej. una foto)."""
    if not archivo:
        return ""
    try:
        return archivo.url
    except (ValueError, AttributeError):
        return ""


def recursos_publicos() -> dict:
    """Assets fijos servidos por el backend (static) para el frontend."""
    return {
        "campus_aerial": url_estatica("lugares/img/campus-aerial.jpg"),
        "pasillo_fup": url_estatica("lugares/img/pasillo-fup.jpg"),
        "fup_fachada": url_estatica("lugares/img/fup-fachada.jpg"),
        "modelo_fup": url_estatica("lugares/modelos/edificio_fup_web.glb"),
        "planos": {
            "planta_baja": url_estatica("lugares/planos/planta-baja.pdf"),
            "primer_piso": url_estatica("lugares/planos/primer-piso.pdf"),
        },
    }


def _propiedades_osm(propiedades: dict) -> dict:
    """Elimina relaciones OSM anidadas que inflan el payload."""
    return {k: v for k, v in (propiedades or {}).items() if k != "@relations"}


def elemento_feature(elemento: ElementoMapa) -> dict:
    capa = elemento.capa
    estilo = elemento.estilo or (capa.estilo if capa else None)
    return {
        "type": "Feature",
        "id": f"elemento-{elemento.id}",
        "geometry": _geometria(elemento.geom),
        "properties": {
            "id": elemento.id,
            "tipo": "elemento",
            "nombre": elemento.nombre or "Edificio UAGRM",
            "categoria": elemento.categoria,
            "descripcion": elemento.descripcion,
            "capa": {
                "id": capa.id,
                "codigo": capa.codigo,
                "nombre": capa.nombre,
                "slug": capa.slug,
                "color": capa.color,
            },
            "estilo": {
                "color": estilo.color if estilo else capa.color,
                "color_relleno": (
                    estilo.color_relleno if estilo else capa.color
                ),
                "opacidad": float(estilo.opacidad) if estilo else 0.20,
                "grosor": estilo.grosor if estilo else 2,
                "patron": estilo.patron if estilo else "solid",
            },
            "tipo_geometria": elemento.tipo_geometria,
            "area_m2": elemento.area_m2,
            "longitud_m": elemento.longitud_m,
            "codigo_externo": elemento.codigo_externo,
            "fuente": elemento.fuente,
            "propiedades": _propiedades_osm(elemento.propiedades),
        },
    }


def posicion_feature(posicion: Posicion) -> dict:
    return {
        "type": "Feature",
        "id": f"posicion-{posicion.id}",
        "geometry": _geometria(posicion.geom),
        "properties": {
            "id": posicion.id,
            "tipo": "posicion",
            "nombre": posicion.nombre,
            "codigo": posicion.codigo,
            "categoria": posicion.categoria,
            "descripcion": posicion.descripcion,
            "horario": posicion.horario,
            "telefono": posicion.telefono,
            "correo": posicion.correo,
            "imagen": url_media(posicion.foto) or url_estatica(posicion.imagen),
            "servicios": posicion.servicios,
            "precision_m": (
                float(posicion.precision_m) if posicion.precision_m else None
            ),
            "es_actual": posicion.es_actual,
            "capa": (
                {
                    "id": posicion.capa.id,
                    "codigo": posicion.capa.codigo,
                    "nombre": posicion.capa.nombre,
                    "color": posicion.capa.color,
                }
                if posicion.capa
                else None
            ),
        },
    }


def zona_feature(zona: ZonaMonitoreo) -> dict:
    return {
        "type": "Feature",
        "id": f"zona-{zona.id}",
        "geometry": _geometria(zona.geom),
        "properties": {
            "id": zona.id,
            "tipo": "zona",
            "nombre": zona.nombre,
            "codigo": zona.codigo,
            "descripcion": zona.descripcion,
            "tipo_zona": zona.tipo,
            "color": zona.color,
            "area_m2": zona.area_m2,
        },
    }


def _feature_collection(features: list[dict]) -> dict:
    return {"type": "FeatureCollection", "features": features}


def serializar_ruta(ruta: Ruta) -> dict:
    distancia_calculada = round(
        ruta.geom.transform(32720, clone=True).length, 1
    )
    return {
        "id": ruta.id,
        "slug": ruta.slug,
        "nombre": ruta.nombre,
        "descripcion": ruta.descripcion,
        "distancia_m": round(distancia_calculada),
        "distancia_calculada_m": distancia_calculada,
        "duracion_min": max(1, round(distancia_calculada / 75)),
        "accesible": ruta.accesible,
        "geometria": _geometria(ruta.geom),
        "origen": (
            {
                "nombre": ruta.origen.nombre,
                "lat": ruta.origen.geom.y,
                "lng": ruta.origen.geom.x,
            }
            if ruta.origen
            else None
        ),
        "destino": (
            {
                "nombre": ruta.destino.nombre,
                "lat": ruta.destino.geom.y,
                "lng": ruta.destino.geom.x,
            }
            if ruta.destino
            else None
        ),
        "pasos": [
            {
                "orden": paso.orden,
                "tipo": paso.tipo,
                "instruccion": paso.instruccion,
                "distancia_m": paso.distancia_m,
                "lat": paso.geom.y if paso.geom else None,
                "lng": paso.geom.x if paso.geom else None,
            }
            for paso in ruta.pasos.all()
        ],
    }


def serializar_recorrido(recorrido: Recorrido360) -> dict:
    return {
        "id": recorrido.id,
        "slug": recorrido.slug,
        "nombre": recorrido.nombre,
        "descripcion": recorrido.descripcion,
        "categoria": recorrido.categoria,
        "imagen": url_estatica(recorrido.imagen),
        "puntos": recorrido.puntos,
        "lat": recorrido.geom.y,
        "lng": recorrido.geom.x,
    }


def serializar_modelo(modelo: Modelo3D) -> dict:
    return {
        "id": modelo.id,
        "slug": modelo.slug,
        "nombre": modelo.nombre,
        "descripcion": modelo.descripcion,
        "archivo": url_estatica(modelo.archivo),
        "lat": modelo.geom.y,
        "lng": modelo.geom.x,
        # Solo los niveles que tienen plano cargado.
        "planos": [
            {"nivel": nivel, "archivo": url_estatica(ruta)}
            for nivel, ruta in (
                ("Planta baja", modelo.plano_pb),
                ("Primer piso", modelo.plano_p1),
                ("Segundo piso", modelo.plano_p2),
            )
            if ruta
        ],
    }


def serializar_mapa_base(mapa: MapaBase) -> dict:
    return {
        "id": mapa.id,
        "nombre": mapa.nombre,
        "slug": mapa.slug,
        "tipo": mapa.tipo,
        "url": mapa.url,
        "atribucion": mapa.atribucion,
        "max_zoom": mapa.max_zoom,
        "bounds": mapa.bounds,
        "por_defecto": mapa.por_defecto,
    }


def contar_categorias() -> Counter:
    return Counter(
        ElementoMapa.objects.filter(activo=True).values_list(
            "categoria", flat=True
        )
    )


def contar_posiciones_categoria() -> Counter:
    return Counter(
        Posicion.objects.filter(activa=True).values_list("categoria", flat=True)
    )


def resumen_mapa() -> dict:
    categorias = contar_categorias()
    posiciones_categorias = contar_posiciones_categoria()
    return {
        "capas": Capa.objects.filter(activa=True).count(),
        "elementos": ElementoMapa.objects.filter(activo=True).count(),
        "zonas": ZonaMonitoreo.objects.filter(activa=True).count(),
        "posiciones": Posicion.objects.filter(activa=True).count(),
        "rutas": Ruta.objects.filter(activa=True).count(),
        "recorridos": Recorrido360.objects.filter(activo=True).count(),
        "modelos": Modelo3D.objects.filter(activo=True).count(),
        "categorias": dict(categorias),
        "posiciones_categorias": dict(posiciones_categorias),
    }


def accesos_rapidos() -> list[dict]:
    categorias = contar_categorias()
    posiciones = contar_posiciones_categoria()

    def total(*keys: str) -> int:
        return sum(categorias.get(k, 0) + posiciones.get(k, 0) for k in keys)

    return [
        {
            "slug": "facultades",
            "titulo": "Facultades",
            "descripcion": "Decanatos, aulas y pabellones de cada carrera.",
            "icono": "graduation",
            "color": "#2563eb",
            "total": total("facultad", "modulo"),
            "unidad": "edificios",
            "capa": "3",
        },
        {
            "slug": "bibliotecas",
            "titulo": "Bibliotecas",
            "descripcion": "Biblioteca central y salas especializadas.",
            "icono": "book",
            "color": "#0284c7",
            "total": total("biblioteca"),
            "unidad": "espacios",
            "capa": "15",
        },
        {
            "slug": "laboratorios",
            "titulo": "Laboratorios",
            "descripcion": "Cómputo, física, química e investigación.",
            "icono": "flask",
            "color": "#0d9488",
            "total": total("laboratorio"),
            "unidad": "laboratorios",
            "capa": "14",
        },
        {
            "slug": "comedores",
            "titulo": "Comedores",
            "descripcion": "Comedor universitario y kioscos autorizados.",
            "icono": "utensils",
            "color": "#7c3aed",
            "total": total("comedor"),
            "unidad": "puntos",
            "capa": "19",
        },
        {
            "slug": "parqueos",
            "titulo": "Parqueos y Baños",
            "descripcion": "Estacionamientos y sanitarios del campus.",
            "icono": "parking",
            "color": "#0891b2",
            "total": total("parqueo", "sanitario"),
            "unidad": "áreas",
            "capa": "20",
        },
        {
            "slug": "fup",
            "titulo": "FUP y Asociaciones",
            "descripcion": "Federación de profesores y sedes gremiales.",
            "icono": "users",
            "color": "#7c3aed",
            "total": total("gremial"),
            "unidad": "sedes",
            "capa": "7",
        },
        {
            "slug": "oficinas",
            "titulo": "Oficinas Administrativas",
            "descripcion": "DAF, vicerrectorado, registros y trámites.",
            "icono": "building",
            "color": "#1e293b",
            "total": total("oficina"),
            "unidad": "oficinas",
            "capa": "1",
        },
        {
            "slug": "salud",
            "titulo": "Salud y Bienestar",
            "descripcion": "Seguro universitario, enfermería y deportes.",
            "icono": "health",
            "color": "#dc2626",
            "total": total("salud", "deporte"),
            "unidad": "servicios",
            "capa": "16",
        },
    ]


def estadisticas_publicas() -> dict:
    resumen = resumen_mapa()
    resumen["accesos"] = accesos_rapidos()
    resumen["centro"] = {
        "lat": settings.MAP_DEFAULT_LAT,
        "lng": settings.MAP_DEFAULT_LON,
        "zoom": settings.MAP_DEFAULT_ZOOM,
    }
    return resumen


def mapa_payload() -> dict:
    capas = [serializar_capa(c) for c in capas_publicas()]
    elementos = [elemento_feature(e) for e in elementos_activos()]

    posiciones = [
        posicion_feature(p)
        for p in Posicion.objects.filter(activa=True)
        .select_related("capa")
        .order_by("-es_actual", "nombre")
    ]
    zonas = [
        zona_feature(z)
        for z in ZonaMonitoreo.objects.filter(activa=True).order_by("nombre")
    ]
    rutas = [
        serializar_ruta(r)
        for r in Ruta.objects.filter(activa=True)
        .select_related("origen", "destino")
        .prefetch_related("pasos")
    ]
    recorridos = [
        serializar_recorrido(r)
        for r in Recorrido360.objects.filter(activo=True).order_by("orden")
    ]
    modelos = [
        serializar_modelo(m)
        for m in Modelo3D.objects.filter(activo=True).order_by("orden")
    ]
    mapas_base = [
        serializar_mapa_base(m)
        for m in MapaBase.objects.filter(activo=True).order_by("orden")
    ]

    estadisticas = resumen_mapa()
    return {
        "centro": {
            "lat": settings.MAP_DEFAULT_LAT,
            "lng": settings.MAP_DEFAULT_LON,
            "zoom": settings.MAP_DEFAULT_ZOOM,
        },
        "capas": capas,
        "elementos": _feature_collection(elementos),
        "posiciones": _feature_collection(posiciones),
        "zonas": _feature_collection(zonas),
        "rutas": rutas,
        "recorridos": recorridos,
        "modelos": modelos,
        "mapas_base": mapas_base,
        "recursos": recursos_publicos(),
        "estadisticas": estadisticas,
        "accesos": accesos_rapidos(),
    }


def elementos_cercanos(
    *,
    lat: float,
    lng: float,
    radio_m: int,
    limite: int = 20,
    categoria: str | None = None,
) -> list[dict]:
    """Elementos dentro de un radio en metros usando PostGIS/geography.

    A diferencia de un filtro en JavaScript, esta consulta la resuelve PostGIS
    con el índice GiST y devuelve la distancia real en metros.
    """
    punto = Point(lng, lat, srid=4326)
    qs = (
        ElementoMapa.objects.filter(activo=True)
        .select_related("capa", "capa__estilo", "estilo")
    )
    if categoria:
        qs = qs.filter(categoria=categoria)
    qs = qs.extra(
        where=["ST_DWithin(geom::geography, ST_GeogFromText(%s), %s)"],
        params=[punto.ewkt, radio_m],
        select={
            "distancia_m": "ST_Distance(geom::geography, ST_GeogFromText(%s))"
        },
        select_params=[punto.ewkt],
        order_by=["distancia_m"],
    )[:limite]

    resultados: list[dict] = []
    for elemento in qs:
        feature = elemento_feature(elemento)
        feature["properties"]["distancia_m"] = round(
            float(elemento.distancia_m), 1
        )
        resultados.append(feature)
    resultados.sort(key=lambda item: item["properties"]["distancia_m"])
    return resultados


def posiciones_cercanas(
    *,
    lat: float,
    lng: float,
    radio_m: int,
    limite: int = 20,
    categoria: str | None = None,
) -> list[dict]:
    punto = Point(lng, lat, srid=4326)
    qs = Posicion.objects.filter(activa=True).select_related("capa")
    if categoria:
        qs = qs.filter(categoria=categoria)
    qs = qs.extra(
        where=["ST_DWithin(geom::geography, ST_GeogFromText(%s), %s)"],
        params=[punto.ewkt, radio_m],
        select={
            "distancia_m": "ST_Distance(geom::geography, ST_GeogFromText(%s))"
        },
        select_params=[punto.ewkt],
        order_by=["distancia_m"],
    )[:limite]

    resultados: list[dict] = []
    for posicion in qs:
        feature = posicion_feature(posicion)
        feature["properties"]["distancia_m"] = round(
            float(posicion.distancia_m), 1
        )
        resultados.append(feature)
    resultados.sort(key=lambda item: item["properties"]["distancia_m"])
    return resultados


def zonas_que_contienen(*, lat: float, lng: float) -> list[dict]:
    punto = Point(lng, lat, srid=4326)
    return [
        zona_feature(zona)
        for zona in ZonaMonitoreo.objects.filter(
            activa=True, geom__contains=punto
        ).order_by("nombre")
    ]


# ── Ruteo peatonal desde la ubicación del usuario ────────────────────────────

_GIRO = {
    "left": "Gira a la izquierda",
    "right": "Gira a la derecha",
    "slight left": "Gira levemente a la izquierda",
    "slight right": "Gira levemente a la derecha",
    "sharp left": "Gira bruscamente a la izquierda",
    "sharp right": "Gira bruscamente a la derecha",
    "straight": "Sigue derecho",
    "uturn": "Da la vuelta",
}


def _instruccion(paso: dict, destino_nombre: str) -> str:
    maniobra = paso.get("maneuver", {})
    tipo = maniobra.get("type", "")
    calle = paso.get("name") or ""
    metros = round(paso.get("distance", 0))

    if tipo == "arrive":
        return f"Llegaste a {destino_nombre}."
    if tipo == "depart":
        texto = f"Sal por {calle}" if calle else "Comienza a caminar"
    elif tipo in ("roundabout", "rotary", "exit roundabout", "exit rotary"):
        salida = maniobra.get("exit")
        texto = (
            f"En la rotonda, toma la salida {salida}" if salida else "Cruza la rotonda"
        )
    else:
        texto = _GIRO.get(maniobra.get("modifier", ""), "Continúa")
        if calle:
            texto += f" por {calle}"
    return f"{texto} y avanza {metros} m." if metros else f"{texto}."


def _longitud_m(linea) -> float:
    return linea.transform(32720, clone=True).length


def calcular_ruta_peatonal(
    *,
    origen: tuple[float, float],
    destino: tuple[float, float],
    destino_nombre: str,
) -> dict:
    """Ruta a pie desde un punto (lat, lng) hasta otro, con pasos en español.

    Usa OSRM sobre la red peatonal de OpenStreetMap. Si el servicio no
    responde, devuelve una línea recta para no dejar al usuario sin guía.
    Devuelve la misma forma que `serializar_ruta`.
    """
    o_lat, o_lng = origen
    d_lat, d_lng = destino
    pasos: list[dict] = []
    try:
        osrm = ruta_peatonal_osrm(origen=(o_lng, o_lat), destino=(d_lng, d_lat))
        # OSRM ajusta los extremos a la calle; se unen a los puntos reales.
        coords = [
            (o_lng, o_lat),
            *map(tuple, osrm["geometry"]["coordinates"]),
            (d_lng, d_lat),
        ]
        for indice, paso in enumerate(osrm["legs"][0]["steps"], start=1):
            lng, lat = paso["maneuver"]["location"]
            pasos.append(
                {
                    "orden": indice,
                    "tipo": paso["maneuver"]["type"],
                    "instruccion": _instruccion(paso, destino_nombre),
                    "distancia_m": round(paso.get("distance", 0)),
                    "lat": lat,
                    "lng": lng,
                }
            )
        fuente = "osrm"
    except RuteoNoDisponible:
        coords = [(o_lng, o_lat), (d_lng, d_lat)]
        fuente = "linea_recta"

    linea = LineString(coords, srid=4326)
    distancia = round(_longitud_m(linea))
    if fuente == "linea_recta":
        pasos = [
            {
                "orden": 1,
                "tipo": "depart",
                "instruccion": (
                    f"Camina hacia {destino_nombre}, a {distancia} m en línea recta."
                ),
                "distancia_m": distancia,
                "lat": o_lat,
                "lng": o_lng,
            },
            {
                "orden": 2,
                "tipo": "arrive",
                "instruccion": f"Llegaste a {destino_nombre}.",
                "distancia_m": 0,
                "lat": d_lat,
                "lng": d_lng,
            },
        ]

    return {
        "id": 0,
        "slug": "desde-mi-ubicacion",
        "nombre": f"Ruta a {destino_nombre}",
        "descripcion": "Ruta a pie calculada desde tu ubicación.",
        "distancia_m": distancia,
        "distancia_calculada_m": distancia,
        "duracion_min": max(1, round(distancia / 75)),
        "accesible": False,
        "fuente": fuente,
        "geometria": _geometria(linea),
        "origen": {"nombre": "Tu ubicación", "lat": o_lat, "lng": o_lng},
        "destino": {"nombre": destino_nombre, "lat": d_lat, "lng": d_lng},
        "pasos": pasos,
    }
