"""Siembra el catálogo SIG y los datos geográficos del campus UAGRM.

Fuentes:
- `apps/lugares/data/uagrm_edificios.geojson` (Overpass/OSM, 264 features).
- `apps/lugares/data/capa07_fup.geojson` (punto de la FUP).

El comando es idempotente: sin `--force` no hace nada si ya hay capas. Con
`--force` reemplaza los datos espaciales (no borra usuarios).
"""

from __future__ import annotations

import json
from pathlib import Path

from django.conf import settings
from django.contrib.auth import get_user_model
from django.contrib.gis.geos import GEOSGeometry, LineString, Point
from django.core.files.base import ContentFile
from django.core.files.storage import default_storage
from django.core.management.base import BaseCommand
from django.db import transaction

from apps.lugares.models import (
    Capa,
    CategoriaLugar,
    ElementoMapa,
    Estilo,
    MapaBase,
    Modelo3D,
    PasoRuta,
    Posicion,
    Recorrido360,
    Ruta,
    TipoGeometria,
    ZonaMonitoreo,
)
from apps.usuarios.models import PerfilUsuario

User = get_user_model()

CAPAS = [
    ("1", "Oficinas Administrativas Principales", "oficinas-administrativas", "G21", "#1e293b", "building", TipoGeometria.POLIGONO),
    ("2", "Oficinas del Rectorado", "rectorado", "G3", "#1d4ed8", "landmark", TipoGeometria.POLIGONO),
    ("3", "Facultades y Carreras", "facultades", "base", "#2563eb", "graduation", TipoGeometria.POLIGONO),
    ("4", "Oficinas del Vicerrectorado", "vicerrectorado", "G14", "#4f46e5", "briefcase", TipoGeometria.POLIGONO),
    ("5", "Vicerrectorado (Complementaria)", "vicerrectorado-complementaria", "G16", "#6366f1", "briefcase", TipoGeometria.POLIGONO),
    ("6", "Órganos Especiales", "organos-especiales", "G19", "#a855f7", "shield", TipoGeometria.POLIGONO),
    ("7", "FUP y Asociaciones Docentes", "fup-asociaciones", "G18", "#7c3aed", "users", TipoGeometria.MIXTA),
    ("8", "Escuelas de Posgrado", "posgrado", "G1", "#c026d3", "award", TipoGeometria.POLIGONO),
    ("9", "Decanatos y Vicedecanatos", "decanatos", "G12", "#db2777", "id", TipoGeometria.POLIGONO),
    ("10", "Direcciones de Carrera", "direcciones-carrera", "G15", "#e11d48", "id", TipoGeometria.POLIGONO),
    ("11", "Oficinas de Acreditación", "acreditacion", "G22", "#f97316", "check", TipoGeometria.POLIGONO),
    ("12", "Extensión e Investigación", "extension-investigacion", "G7", "#f59e0b", "flask", TipoGeometria.POLIGONO),
    ("13", "DETIC y CPDs Facultativos", "detic-cpd", "G4", "#10b981", "server", TipoGeometria.POLIGONO),
    ("14", "Laboratorios", "laboratorios", "G20", "#059669", "flask", TipoGeometria.POLIGONO),
    ("15", "Bibliotecas", "bibliotecas", "G6", "#0ea5e9", "book", TipoGeometria.POLIGONO),
    ("16", "Puntos de Interés Externo", "puntos-interes", "G17", "#14b8a6", "sparkles", TipoGeometria.PUNTO),
    ("17", "Kioscos y Fotocopiadoras", "kioscos", "G2", "#84cc16", "store", TipoGeometria.PUNTO),
    ("18", "Campos Deportivos", "campos-deportivos", "G5", "#22c55e", "trophy", TipoGeometria.POLIGONO),
    ("19", "Comedores y Lugares de Comida", "comedores", "G10", "#ef4444", "utensils", TipoGeometria.PUNTO),
    ("20", "Parqueos y Sanitarios", "parqueos-sanitarios", "G8", "#64748b", "parking", TipoGeometria.POLIGONO),
    ("21", "Escaneo / Realidad Aumentada", "realidad-aumentada", "G11", "#06b6d4", "scan", TipoGeometria.PUNTO),
    ("22", "Opciones de Navegación / Rutas", "rutas", "G9", "#eab308", "route", TipoGeometria.LINEA),
]

CATEGORIA_A_CAPA = {
    CategoriaLugar.FACULTAD: "3",
    CategoriaLugar.MODULO: "3",
    CategoriaLugar.BIBLIOTECA: "15",
    CategoriaLugar.LABORATORIO: "14",
    CategoriaLugar.COMEDOR: "19",
    CategoriaLugar.DEPORTE: "18",
    CategoriaLugar.OFICINA: "1",
    CategoriaLugar.SALUD: "16",
    CategoriaLugar.PARQUEO: "20",
    CategoriaLugar.SANITARIO: "20",
    CategoriaLugar.GREMIAL: "7",
    CategoriaLugar.ACCESO: "3",
    CategoriaLugar.OTRO: "3",
}

# Elementos cuyo nombre confunde al clasificador: id OSM -> (categoría, capa).
# La FUL es la federación de estudiantes: no pertenece a la capa 7 (docentes).
EXCEPCIONES_OSM = {
    "way/310183821": (CategoriaLugar.OTRO, "16"),
}

DEMO_USERS = [
    ("Carlos", "Mendoza", "cmendoza@uagrm.edu.bo", "editor", "7"),
    ("Mariana", "Rios", "mrios@uagrm.edu.bo", "editor", "3"),
    ("Roberto", "Vaca", "rvaca@uagrm.edu.bo", "editor", "14"),
    ("Claudia", "Justiniano", "cjustiniano@uagrm.edu.bo", "administrador", None),
    ("Fernando", "Saucedo", "fsaucedo@uagrm.edu.bo", "editor", "12"),
    ("Patricia", "Mercado", "pmercado@uagrm.edu.bo", "editor", "20"),
]


def _centro(geometry: dict) -> tuple[float, float] | None:
    if geometry["type"] == "Point":
        return geometry["coordinates"][0], geometry["coordinates"][1]
    if geometry["type"] == "Polygon":
        puntos = [p for anillo in geometry["coordinates"] for p in anillo]
    elif geometry["type"] == "MultiPolygon":
        puntos = [
            p
            for poligono in geometry["coordinates"]
            for anillo in poligono
            for p in anillo
        ]
    else:
        return None
    return (
        sum(p[0] for p in puntos) / len(puntos),
        sum(p[1] for p in puntos) / len(puntos),
    )


def _clasificar(props: dict) -> str:
    nombre = (props.get("name") or "").lower()
    if any(k in nombre for k in ("federaci", "fup", "gremial")):
        return CategoriaLugar.GREMIAL
    if "biblioteca" in nombre:
        return CategoriaLugar.BIBLIOTECA
    if any(k in nombre for k in ("laborator", "laborat", " lab")):
        return CategoriaLugar.LABORATORIO
    if any(k in nombre for k in ("comedor", "cafeter", "kiosco", "fotocop")):
        return CategoriaLugar.COMEDOR
    if any(k in nombre for k in ("clinica", "clínica", "salud", "enfermer", "bienestar")):
        return CategoriaLugar.SALUD
    if props.get("amenity") == "parking" or props.get("parking"):
        return CategoriaLugar.PARQUEO
    if props.get("amenity") == "toilets":
        return CategoriaLugar.SANITARIO
    if props.get("leisure") in {"pitch", "sports_centre", "sports_hall", "park"}:
        return CategoriaLugar.DEPORTE
    if props.get("sport"):
        return CategoriaLugar.DEPORTE
    if any(k in nombre for k in ("decanato", "direcci", "oficina", "rectorado", "vicerrector")):
        return CategoriaLugar.OFICINA
    if props.get("office"):
        return CategoriaLugar.OFICINA
    if any(k in nombre for k in ("facultad", "módulo", "modulo", "aula", "pabell")):
        return CategoriaLugar.MODULO
    return CategoriaLugar.OTRO


def _categoria_y_capa(props: dict) -> tuple[str, str]:
    excepcion = EXCEPCIONES_OSM.get(props.get("@id"))
    if excepcion:
        return excepcion
    categoria = _clasificar(props)
    return categoria, CATEGORIA_A_CAPA.get(categoria, "3")


def _propiedades_utiles(props: dict) -> dict:
    claves = (
        "name",
        "short_name",
        "building",
        "amenity",
        "faculty",
        "office",
        "leisure",
        "sport",
        "opening_hours",
        "description",
        "website",
        "phone",
        "operator",
        "operator:short",
        "uagrm:id",
        "addr:street",
        "addr:housenumber",
        "wheelchair",
        "capacity:disabled",
        "surface",
        "roof:shape",
        "start_date",
    )
    return {k: props[k] for k in claves if props.get(k) not in (None, "", [])}


class Command(BaseCommand):
    help = "Carga capas, edificios, zonas, rutas y recorridos del campus UAGRM."

    def add_arguments(self, parser):
        parser.add_argument(
            "--force",
            action="store_true",
            help="Reemplaza los datos espaciales existentes.",
        )

    @transaction.atomic
    def handle(self, *args, **options):
        if Capa.objects.exists() and not options["force"]:
            self._asegurar_foto_fup()
            self.stdout.write(
                self.style.WARNING(
                    "Los datos SIG ya existen; usa `seed_sig --force` para recargar."
                )
            )
            return

        capas = self._crear_capas()
        self._crear_mapas_base()

        if options["force"]:
            self._limpiar_datos_espaciales()

        datos = Path(settings.BASE_DIR) / "apps" / "lugares" / "data"
        edificios = json.loads(
            (datos / "uagrm_edificios.geojson").read_text(encoding="utf-8")
        )
        fup_data = json.loads(
            (datos / "capa07_fup.geojson").read_text(encoding="utf-8")
        )

        elementos = self._importar_edificios(edificios, capas)
        zonas = self._crear_zonas(edificios, fup_data)
        posiciones = self._crear_posiciones(fup_data, elementos, capas)
        self._crear_ruta(posiciones, capas)
        self._crear_experiencias(posiciones)
        self._crear_usuarios_demo(capas)

        self.stdout.write(
            self.style.SUCCESS(
                "Seed SIG completo: "
                f"{len(capas)} capas, {len(elementos)} elementos, "
                f"{len(zonas)} zonas, {len(posiciones)} posiciones."
            )
        )

    def _crear_capas(self) -> dict[str, Capa]:
        capas: dict[str, Capa] = {}
        for orden, (codigo, nombre, slug, grupo, color, icono, tipo) in enumerate(
            CAPAS, start=1
        ):
            estilo, _ = Estilo.objects.update_or_create(
                nombre=f"Estilo capa {codigo}",
                defaults={
                    "color": color,
                    "color_relleno": color,
                    "opacidad": 0.18,
                    "grosor": 2,
                    "patron": "solid",
                    "icono": icono,
                },
            )
            capa, _ = Capa.objects.update_or_create(
                codigo=codigo,
                defaults={
                    "nombre": nombre,
                    "slug": slug,
                    "descripcion": f"Capa {codigo} del catálogo SIG UAGRM.",
                    "tipo_geometria": tipo,
                    "color": color,
                    "icono": icono,
                    "grupo": grupo,
                    "estilo": estilo,
                    "activa": True,
                    "publica": True,
                    "orden": orden,
                },
            )
            capas[codigo] = capa
        self.stdout.write(f"Capas: {len(capas)}")
        return capas

    def _crear_mapas_base(self) -> None:
        MapaBase.objects.update_or_create(
            slug="osm",
            defaults={
                "nombre": "OpenStreetMap",
                "tipo": "tiles",
                "url": "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
                "atribucion": "© OpenStreetMap contributors",
                "max_zoom": 19,
                "por_defecto": True,
                "activo": True,
                "orden": 1,
            },
        )
        MapaBase.objects.update_or_create(
            slug="satelite",
            defaults={
                "nombre": "Satélite Esri",
                "tipo": "tiles",
                "url": (
                    "https://server.arcgisonline.com/ArcGIS/rest/services/"
                    "World_Imagery/MapServer/tile/{z}/{y}/{x}"
                ),
                "atribucion": "Tiles © Esri — Maxar, Earthstar Geographics",
                "max_zoom": 19,
                "por_defecto": False,
                "activo": True,
                "orden": 2,
            },
        )

    def _limpiar_datos_espaciales(self) -> None:
        PasoRuta.objects.all().delete()
        Ruta.objects.all().delete()
        Recorrido360.objects.all().delete()
        Modelo3D.objects.all().delete()
        ElementoMapa.objects.all().delete()
        Posicion.objects.all().delete()
        ZonaMonitoreo.objects.all().delete()

    def _importar_edificios(self, data: dict, capas: dict[str, Capa]) -> list[ElementoMapa]:
        elementos: list[ElementoMapa] = []
        vistos = 0
        for feature in data.get("features", []):
            geometria = feature.get("geometry") or {}
            props = feature.get("properties") or {}
            if geometria.get("type") not in {"Polygon", "MultiPolygon"}:
                continue
            centro = _centro(geometria)
            if not centro:
                continue
            lng, lat = centro
            if not (-63.202 < lng < -63.185 and -17.782 < lat < -17.770):
                continue
            if props.get("@id") == "way/165843591":
                continue
            try:
                geom = GEOSGeometry(json.dumps(geometria), srid=4326)
                if not geom.valid:
                    geom = geom.buffer(0)
                if geom.empty:
                    continue
                extension = geom.extent
                ancho = extension[2] - extension[0]
                alto = extension[3] - extension[1]
                if ancho > 0.0025 and alto > 0.0025:
                    continue
            except Exception:
                continue

            categoria, codigo_capa = _categoria_y_capa(props)
            nombre = (props.get("name") or "").strip()
            if not nombre:
                identificador = props.get("uagrm:id") or props.get("@id") or ""
                nombre = (
                    f"Edificio {identificador.split('/')[-1]}"
                    if identificador
                    else "Edificio UAGRM"
                )
            estilo = capas[codigo_capa].estilo
            elemento, _ = ElementoMapa.objects.update_or_create(
                codigo_externo=props.get("@id"),
                defaults={
                    "nombre": nombre,
                    "categoria": categoria,
                    "capa": capas[codigo_capa],
                    "estilo": estilo,
                    "geom": geom,
                    "propiedades": _propiedades_utiles(props),
                    "fuente": "OSM / Overpass",
                    "activo": True,
                },
            )
            elementos.append(elemento)
            vistos += 1

        self.stdout.write(f"Edificios importados: {vistos}")
        return elementos

    def _crear_zonas(self, data: dict, fup_data: dict) -> list[ZonaMonitoreo]:
        zonas: list[ZonaMonitoreo] = []
        campus = next(
            (
                f
                for f in data.get("features", [])
                if (f.get("properties") or {}).get("@id") == "way/165843591"
            ),
            None,
        )
        if campus:
            geom = GEOSGeometry(json.dumps(campus["geometry"]), srid=4326)
            zona, _ = ZonaMonitoreo.objects.update_or_create(
                codigo="CAMPUS-CENTRAL",
                defaults={
                    "nombre": "Campus Universitario UAGRM",
                    "descripcion": "Zona de monitoreo del campus central.",
                    "tipo": "campus",
                    "color": "#0ea5e9",
                    "geom": geom,
                    "activa": True,
                },
            )
            zonas.append(zona)

        fup = fup_data["features"][0]
        lng, lat = fup["geometry"]["coordinates"]
        zona_fup, _ = ZonaMonitoreo.objects.update_or_create(
            codigo="ZONA-FUP",
            defaults={
                "nombre": "Entorno del Edificio FUP",
                "descripcion": "Buffer de referencia de 100 m alrededor de la FUP.",
                "tipo": "area",
                "color": "#7c3aed",
                "geom": Point(lng, lat, srid=4326).buffer(0.0009),
                "activa": True,
            },
        )
        zonas.append(zona_fup)
        self.stdout.write(f"Zonas: {len(zonas)}")
        return zonas

    def _crear_posiciones(
        self, fup_data: dict, elementos: list[ElementoMapa], capas: dict[str, Capa]
    ) -> list[Posicion]:
        fup_feature = fup_data["features"][0]
        fup_lng, fup_lat = fup_feature["geometry"]["coordinates"]
        posiciones: list[Posicion] = []

        fup, _ = Posicion.objects.update_or_create(
            codigo="FUP",
            defaults={
                "nombre": "Federación Universitaria de Profesores",
                "categoria": CategoriaLugar.GREMIAL,
                "descripcion": (
                    "Sede central de la FUP: atención gremial, asesoría legal, "
                    "convenios y beneficios para docentes."
                ),
                "geom": Point(fup_lng, fup_lat, srid=4326),
                "precision_m": 1.5,
                "fuente": "OSM",
                "capa": capas["7"],
                "horario": "Lunes a viernes 08:00 – 18:30",
                "telefono": "+591 3 334-2121",
                "correo": "contacto@fup-uagrm.edu.bo",
                "imagen": "",
                "servicios": [
                    "Asesoría legal y gremial universitaria",
                    "Convenios de salud y seguro médico docente",
                    "Defensa estatutaria y salas de reuniones",
                ],
                "es_actual": False,
                "activa": True,
            },
        )
        self._guardar_foto_fup(fup)
        posiciones.append(fup)

        def buscar(*claves: str) -> ElementoMapa | None:
            for elemento in elementos:
                nombre = (elemento.nombre or "").lower()
                if any(clave in nombre for clave in claves):
                    return elemento
            return None

        entrada = Point(-63.1920, -17.7793, srid=4326)
        accesos, _ = Posicion.objects.update_or_create(
            codigo="ENTRADA-PRINCIPAL",
            defaults={
                "nombre": "Entrada Principal",
                "categoria": CategoriaLugar.ACCESO,
                "descripcion": "Acceso peatonal principal por Avenida Centenario.",
                "geom": entrada,
                "fuente": "Referencia SIG UAGRM",
                "capa": capas["3"],
                "servicios": ["Acceso peatonal", "Rampa accesible"],
                "activa": True,
            },
        )
        posiciones.append(accesos)

        biblioteca = buscar("biblioteca")
        if biblioteca:
            pos, _ = Posicion.objects.update_or_create(
                codigo="BIBLIOTECA",
                defaults={
                    "nombre": biblioteca.nombre,
                    "categoria": CategoriaLugar.BIBLIOTECA,
                    "descripcion": "Biblioteca y sala de lectura del campus.",
                    "geom": biblioteca.geom.centroid,
                    "fuente": "OSM",
                    "capa": capas["15"],
                    "horario": "Lunes a viernes 07:30 – 21:00",
                    "activa": True,
                },
            )
            posiciones.append(pos)

        comedor = buscar("comedor", "cafeter", "kiosco")
        if comedor:
            pos, _ = Posicion.objects.update_or_create(
                codigo="COMEDOR",
                defaults={
                    "nombre": comedor.nombre,
                    "categoria": CategoriaLugar.COMEDOR,
                    "descripcion": "Comedor universitario y puntos de alimentación.",
                    "geom": comedor.geom.centroid,
                    "fuente": "OSM",
                    "capa": capas["19"],
                    "horario": "Lunes a sábado 07:00 – 16:00",
                    "activa": True,
                },
            )
        else:
            # El extracto OSM no incluye el comedor: se registra como referencia.
            pos, _ = Posicion.objects.update_or_create(
                codigo="COMEDOR",
                defaults={
                    "nombre": "Comedor Universitario",
                    "categoria": CategoriaLugar.COMEDOR,
                    "descripcion": (
                        "Comedor universitario del campus (ubicación de "
                        "referencia SIG UAGRM)."
                    ),
                    "geom": Point(-63.1907, -17.7760, srid=4326),
                    "fuente": "Referencia SIG UAGRM",
                    "capa": capas["19"],
                    "horario": "Lunes a sábado 07:00 – 16:00",
                    "activa": True,
                },
            )
        posiciones.append(pos)

        cancha = next(
            (e for e in elementos if e.categoria == CategoriaLugar.DEPORTE), None
        )
        if cancha:
            pos, _ = Posicion.objects.update_or_create(
                codigo="CANCHAS",
                defaults={
                    "nombre": cancha.nombre or "Campos deportivos",
                    "categoria": CategoriaLugar.DEPORTE,
                    "descripcion": "Canchas y espacios deportivos del campus.",
                    "geom": cancha.geom.centroid,
                    "fuente": "OSM",
                    "capa": capas["18"],
                    "activa": True,
                },
            )
            posiciones.append(pos)

        # Punto de referencia del Módulo 225 para la ruta de ejemplo. Se usa la
        # coordenada del inicio del trazado OSM para que no haya un salto entre
        # el origen y la primera calle de la ruta.
        geom_225 = Point(-63.19495, -17.77716, srid=4326)
        modulo, _ = Posicion.objects.update_or_create(
            codigo="MODULO-225",
            defaults={
                "nombre": "Módulo 225",
                "categoria": CategoriaLugar.MODULO,
                "descripcion": "Punto de partida de la ruta de ejemplo hacia la FUP.",
                "geom": geom_225,
                "fuente": "Referencia SIG UAGRM",
                "capa": capas["3"],
                "activa": True,
            },
        )
        posiciones.append(modulo)
        self.stdout.write(f"Posiciones: {len(posiciones)}")
        return posiciones

    def _guardar_foto_fup(self, fup: Posicion) -> None:
        """Copia la foto de la FUP desde static al almacenamiento de media.

        Es una imagen editable desde el admin: se guarda en MEDIA_ROOT para que
        pueda reemplazarse sin recompilar el frontend.
        """
        origen = (
            Path(settings.BASE_DIR)
            / "apps"
            / "lugares"
            / "static"
            / "lugares"
            / "img"
            / "fup-fachada.jpg"
        )
        if not origen.exists():
            self.stdout.write(
                self.style.WARNING("No se encontró la foto fuente de la FUP.")
            )
            return
        destino = "posiciones/fup-fachada.jpg"
        if default_storage.exists(destino):
            default_storage.delete(destino)
        fup.foto.save(
            "fup-fachada.jpg",
            ContentFile(origen.read_bytes()),
            save=True,
        )

    def _asegurar_foto_fup(self) -> None:
        """Garantiza que la foto de la FUP exista en media sin recargar datos."""
        fup = Posicion.objects.filter(codigo="FUP").first()
        if not fup:
            return
        if fup.foto and fup.foto.storage.exists(fup.foto.name):
            return
        self._guardar_foto_fup(fup)

    def _crear_ruta(self, posiciones: list[Posicion], capas: dict[str, Capa]) -> None:
        por_codigo = {p.codigo: p for p in posiciones}
        origen = por_codigo["MODULO-225"]
        destino = por_codigo["FUP"]
        trazado = LineString(
            (
                (origen.geom.x, origen.geom.y),
                (-63.1947291, -17.7772287),
                (-63.1946078, -17.7772690),
                (-63.1945572, -17.7772660),
                (-63.1942508, -17.7773658),
                (-63.1941795, -17.7773973),
                (-63.1938295, -17.7775161),
                (-63.1938054, -17.7775159),
                (-63.1937225, -17.7775159),
                (-63.1936725, -17.7775306),
                (-63.1935630, -17.7775347),
                (-63.1934266, -17.7776104),
                (-63.1934154, -17.7776134),
                (-63.1930533, -17.7763404),
                (-63.1930429, -17.7763119),
                (-63.1930349, -17.7762829),
                (-63.1927318, -17.7753147),
                (-63.1926748, -17.7751286),
                (-63.1925398, -17.7747749),
                (-63.1923811, -17.7744386),
                (destino.geom.x, destino.geom.y),
            ),
            srid=4326,
        )
        ruta, _ = Ruta.objects.update_or_create(
            slug="fup",
            defaults={
                "nombre": "Ruta a Edificio FUP",
                "descripcion": (
                    "Recorrido accesible desde el Módulo 225 hasta la sede de la "
                    "Federación Universitaria de Profesores."
                ),
                "origen": origen,
                "destino": destino,
                "geom": trazado,
                "distancia_m": max(
                    1, round(trazado.transform(32720, clone=True).length)
                ),
                "duracion_min": max(
                    1,
                    round(
                        trazado.transform(32720, clone=True).length / 75
                    ),
                ),
                "accesible": True,
                "activa": True,
            },
        )
        pasos = [
            (
                "salida",
                "Salida: Módulo 225",
                "Dirígete hacia el este por el pasaje universitario.",
                80,
                (origen.geom.x, origen.geom.y),
            ),
            (
                "recto",
                "Cruce Módulo 214",
                "Continúa recto hacia la rotonda de Tecnología.",
                150,
                (-63.1938295, -17.7775161),
            ),
            (
                "izquierda",
                "Gira a la izquierda hacia Avenida Busch",
                "A 160 m gira a la izquierda por el eje central.",
                160,
                (-63.1934154, -17.7776134),
            ),
            (
                "cruce",
                "Cruza Avenida Busch",
                "Paso peatonal señalizado con rampas y accesibilidad.",
                80,
                (-63.1930349, -17.7762829),
            ),
            (
                "derecha",
                "Calle Facultativa",
                "Gira a la derecha hasta la entrada principal de la FUP.",
                70,
                (-63.1925398, -17.7747749),
            ),
            (
                "llegada",
                "Llegada: Edificio FUP",
                "Entrada principal por planta baja.",
                0,
                (destino.geom.x, destino.geom.y),
            ),
        ]
        for orden, (tipo, instruccion, detalle, distancia, punto) in enumerate(
            pasos, start=1
        ):
            PasoRuta.objects.update_or_create(
                ruta=ruta,
                orden=orden,
                defaults={
                    "tipo": tipo,
                    "instruccion": f"{instruccion}. {detalle}",
                    "distancia_m": distancia,
                    "geom": Point(punto[0], punto[1], srid=4326),
                },
            )

    def _crear_experiencias(self, posiciones: list[Posicion]) -> None:
        por_codigo = {p.codigo: p for p in posiciones}
        fup = por_codigo["FUP"]
        entrada = por_codigo["ENTRADA-PRINCIPAL"]
        biblioteca = por_codigo.get("BIBLIOTECA", fup)
        canchas = por_codigo.get("CANCHAS", entrada)

        recorridos = [
            ("entrada-principal", "Entrada Principal", "exterior", "lugares/img/campus-aerial.jpg", entrada, 4, 0),
            ("pasillo-central-fup", "Pasillo Central FUP", "interior", "lugares/img/pasillo-fup.jpg", fup, 6, 1),
            ("oficina-fup", "Oficina FUP y Decanato", "interior", "lugares/img/pasillo-fup.jpg", fup, 3, 2),
            ("biblioteca-central", "Biblioteca Central CRAI", "interior", "lugares/img/pasillo-fup.jpg", biblioteca, 8, 3),
            ("canchas-polideportivo", "Canchas y Polideportivo", "aereo", "lugares/img/campus-aerial.jpg", canchas, 5, 4),
        ]
        for slug, nombre, categoria, imagen, posicion, puntos, orden in recorridos:
            Recorrido360.objects.update_or_create(
                slug=slug,
                defaults={
                    "nombre": nombre,
                    "descripcion": "Recorrido inmersivo georreferenciado del campus.",
                    "categoria": categoria,
                    "imagen": imagen,
                    "geom": posicion.geom,
                    "puntos": puntos,
                    "activo": True,
                    "orden": orden,
                },
            )

        Modelo3D.objects.update_or_create(
            slug="edificio-fup",
            defaults={
                "nombre": "Edificio FUP",
                "descripcion": (
                    "Modelo 3D del edificio de la Federación Universitaria de "
                    "Profesores, con fachada, aulas y cubierta."
                ),
                "archivo": "lugares/modelos/edificio_fup_web.glb",
                "geom": fup.geom,
                "plano_pb": "lugares/planos/planta-baja.pdf",
                "plano_p1": "lugares/planos/primer-piso.pdf",
                "plano_p2": "lugares/planos/segundo-piso.pdf",
                "activo": True,
                "orden": 1,
            },
        )
        self.stdout.write(f"Recorridos 360: {len(recorridos)}; modelo 3D: 1")

    def _crear_usuarios_demo(self, capas: dict[str, Capa]) -> None:
        if not settings.DEBUG:
            return
        creados = 0
        for nombre, apellido, email, rol, capa_codigo in DEMO_USERS:
            usuario = User.objects.filter(email__iexact=email).first()
            if not usuario:
                usuario = User(
                    username=email.split("@")[0],
                    email=email,
                    first_name=nombre,
                    last_name=apellido,
                    is_staff=(rol == "administrador"),
                    is_active=True,
                )
                usuario.set_unusable_password()
                usuario.save()
                creados += 1
            perfil, _ = PerfilUsuario.objects.get_or_create(usuario=usuario)
            perfil.rol = rol
            perfil.capa = capas.get(capa_codigo) if capa_codigo else None
            perfil.activo = True
            perfil.save()
        if creados:
            self.stdout.write(f"Usuarios demo creados: {creados}")
