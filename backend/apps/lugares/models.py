"""Modelo de datos del SIG universitario Orienta UAGRM.

Todo dato geográfico se almacena en WGS84 (EPSG:4326). Los campos geométricos
usan `spatial_index=True`, por lo que GeoDjango crea un índice **GiST** sobre
cada columna (zona_monitoreo.geom, posicion.geom, elemento_mapa.geom, etc.).

Capas de datos:
- `Capa` + `Estilo`: catálogo de capas y simbología.
- `MapaBase`: teselas raster / imágenes de mapa.
- `ZonaMonitoreo`: polígonos de zonas del campus.
- `Posicion`: puntos de interés y posiciones georreferenciadas.
- `ElementoMapa`: puntos, líneas y multipolígonos (edificios, canchas, rutas).
- `Ruta` + `PasoRuta`: navegación paso a paso.
- `Recorrido360` / `Modelo3D`: experiencias inmersivas.
"""

from django.contrib.gis.db import models as gis_models
from django.db import models


class TipoGeometria(models.TextChoices):
    PUNTO = "punto", "Punto"
    LINEA = "linea", "Línea"
    POLIGONO = "poligono", "Polígono"
    MULTIPOLIGONO = "multipoligono", "Multipolígono"
    MIXTA = "mixta", "Mixta"


class CategoriaLugar(models.TextChoices):
    FACULTAD = "facultad", "Facultad / carrera"
    MODULO = "modulo", "Módulo / aula"
    BIBLIOTECA = "biblioteca", "Biblioteca"
    LABORATORIO = "laboratorio", "Laboratorio"
    COMEDOR = "comedor", "Comedor / kiosco"
    DEPORTE = "deporte", "Campo deportivo"
    OFICINA = "oficina", "Oficina administrativa"
    SALUD = "salud", "Salud / bienestar"
    PARQUEO = "parqueo", "Parqueo"
    SANITARIO = "sanitario", "Sanitario"
    GREMIAL = "gremial", "Gremial / FUP"
    ACCESO = "acceso", "Acceso / entrada"
    OTRO = "otro", "Otro"


class Estilo(models.Model):
    nombre = models.CharField("nombre", max_length=100, unique=True)
    color = models.CharField("color de trazo", max_length=7, default="#2563eb")
    color_relleno = models.CharField("color de relleno", max_length=7, default="#2563eb")
    opacidad = models.DecimalField(
        "opacidad", max_digits=3, decimal_places=2, default=0.20
    )
    grosor = models.PositiveSmallIntegerField("grosor", default=2)
    patron = models.CharField(
        "patrón",
        max_length=10,
        choices=[("solid", "Sólido"), ("dash", "Guiones"), ("dot", "Puntos")],
        default="solid",
    )
    icono = models.CharField("icono", max_length=40, default="map-pin")

    class Meta:
        db_table = "estilo"
        verbose_name = "estilo"
        verbose_name_plural = "estilos"
        ordering = ["nombre"]

    def __str__(self) -> str:
        return self.nombre


class Capa(models.Model):
    codigo = models.CharField("código", max_length=10, unique=True)
    nombre = models.CharField("nombre", max_length=120)
    slug = models.SlugField("slug", max_length=120, unique=True)
    descripcion = models.TextField("descripción", blank=True)
    tipo_geometria = models.CharField(
        "tipo de geometría",
        max_length=20,
        choices=TipoGeometria.choices,
        default=TipoGeometria.POLIGONO,
    )
    color = models.CharField("color", max_length=7, default="#2563eb")
    icono = models.CharField("icono", max_length=40, default="layers")
    grupo = models.CharField("grupo responsable", max_length=20, blank=True)
    estilo = models.ForeignKey(
        Estilo,
        verbose_name="estilo",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="capas",
    )
    activa = models.BooleanField("activa", default=True)
    publica = models.BooleanField("pública", default=True)
    orden = models.PositiveSmallIntegerField("orden", default=0)

    class Meta:
        db_table = "capa"
        verbose_name = "capa"
        verbose_name_plural = "capas"
        ordering = ["orden", "codigo"]

    def __str__(self) -> str:
        return f"{self.codigo}. {self.nombre}"


class MapaBase(models.Model):
    TIPO = [("tiles", "Teselas raster"), ("image", "Imagen de mapa"), ("wms", "WMS")]

    nombre = models.CharField("nombre", max_length=100)
    slug = models.SlugField("slug", max_length=100, unique=True)
    tipo = models.CharField("tipo", max_length=10, choices=TIPO, default="tiles")
    url = models.CharField("URL de teselas", max_length=500)
    atribucion = models.CharField("atribución", max_length=300, blank=True)
    max_zoom = models.PositiveSmallIntegerField("zoom máximo", default=19)
    bounds = models.JSONField("límites", default=list, blank=True)
    por_defecto = models.BooleanField("por defecto", default=False)
    activo = models.BooleanField("activo", default=True)
    orden = models.PositiveSmallIntegerField("orden", default=0)

    class Meta:
        db_table = "mapa_base"
        verbose_name = "mapa base"
        verbose_name_plural = "mapas base"
        ordering = ["orden", "nombre"]

    def __str__(self) -> str:
        return self.nombre


class ZonaMonitoreo(models.Model):
    TIPO = [
        ("campus", "Campus"),
        ("modulo", "Módulo"),
        ("sede", "Sede"),
        ("area", "Área operativa"),
    ]

    nombre = models.CharField("nombre", max_length=150)
    codigo = models.CharField("código", max_length=30, unique=True)
    descripcion = models.TextField("descripción", blank=True)
    tipo = models.CharField("tipo", max_length=10, choices=TIPO, default="campus")
    color = models.CharField("color", max_length=7, default="#0ea5e9")
    geom = gis_models.PolygonField("geometría", srid=4326, dim=2)
    activa = models.BooleanField("activa", default=True)
    creado_en = models.DateTimeField("creado en", auto_now_add=True)
    actualizado_en = models.DateTimeField("actualizado en", auto_now=True)

    class Meta:
        db_table = "zona_monitoreo"
        verbose_name = "zona de monitoreo"
        verbose_name_plural = "zonas de monitoreo"
        ordering = ["nombre"]

    def __str__(self) -> str:
        return self.nombre

    @property
    def area_m2(self) -> float:
        return round(self.geom.transform(32720, clone=True).area, 2)


class Posicion(models.Model):
    nombre = models.CharField("nombre", max_length=180)
    codigo = models.CharField("código", max_length=30, unique=True)
    categoria = models.CharField(
        "categoría",
        max_length=20,
        choices=CategoriaLugar.choices,
        default=CategoriaLugar.OTRO,
    )
    descripcion = models.TextField("descripción", blank=True)
    geom = gis_models.PointField("geometría", srid=4326, dim=2)
    precision_m = models.DecimalField(
        "precisión (m)", max_digits=6, decimal_places=2, null=True, blank=True
    )
    fuente = models.CharField("fuente", max_length=60, default="OSM")
    capa = models.ForeignKey(
        Capa,
        verbose_name="capa",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="posiciones",
    )
    horario = models.CharField("horario", max_length=120, blank=True)
    telefono = models.CharField("teléfono", max_length=80, blank=True)
    correo = models.CharField("correo", max_length=120, blank=True)
    imagen = models.CharField("imagen", max_length=255, blank=True)
    foto = models.ImageField(
        "fotografía", upload_to="posiciones/", blank=True, null=True
    )
    servicios = models.JSONField("servicios", default=list, blank=True)
    es_actual = models.BooleanField("es posición actual", default=False)
    activa = models.BooleanField("activa", default=True)
    registrada_en = models.DateTimeField("registrada en", auto_now_add=True)

    class Meta:
        db_table = "posicion"
        verbose_name = "posición"
        verbose_name_plural = "posiciones"
        ordering = ["nombre"]

    def __str__(self) -> str:
        return self.nombre


class ElementoMapa(models.Model):
    nombre = models.CharField("nombre", max_length=180, blank=True)
    codigo_externo = models.CharField(
        "código externo", max_length=80, unique=True, null=True, blank=True
    )
    categoria = models.CharField(
        "categoría",
        max_length=20,
        choices=CategoriaLugar.choices,
        default=CategoriaLugar.OTRO,
    )
    descripcion = models.TextField("descripción", blank=True)
    capa = models.ForeignKey(
        Capa,
        verbose_name="capa",
        on_delete=models.PROTECT,
        related_name="elementos",
    )
    estilo = models.ForeignKey(
        Estilo,
        verbose_name="estilo",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="elementos",
    )
    geom = gis_models.GeometryField("geometría", srid=4326, dim=2)
    propiedades = models.JSONField("propiedades", default=dict, blank=True)
    fuente = models.CharField("fuente", max_length=60, default="OSM")
    activo = models.BooleanField("activo", default=True)
    creado_en = models.DateTimeField("creado en", auto_now_add=True)
    actualizado_en = models.DateTimeField("actualizado en", auto_now=True)

    class Meta:
        db_table = "elemento_mapa"
        verbose_name = "elemento del mapa"
        verbose_name_plural = "elementos del mapa"
        ordering = ["nombre"]
        indexes = [
            models.Index(fields=["activo", "capa"], name="elem_activo_capa_idx"),
            models.Index(fields=["categoria"], name="elem_categoria_idx"),
        ]

    def __str__(self) -> str:
        return self.nombre or f"Elemento {self.pk}"

    @property
    def tipo_geometria(self) -> str:
        return self.geom.geom_type if self.geom else "sin geometría"

    @property
    def area_m2(self) -> float | None:
        if not self.geom or self.geom.geom_type not in {"Polygon", "MultiPolygon"}:
            return None
        return round(self.geom.transform(32720, clone=True).area, 2)

    @property
    def longitud_m(self) -> float | None:
        if not self.geom or self.geom.geom_type not in {
            "LineString",
            "MultiLineString",
        }:
            return None
        return round(self.geom.transform(32720, clone=True).length, 2)


class Ruta(models.Model):
    nombre = models.CharField("nombre", max_length=150)
    slug = models.SlugField("slug", max_length=150, unique=True)
    descripcion = models.TextField("descripción", blank=True)
    origen = models.ForeignKey(
        Posicion,
        verbose_name="origen",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="rutas_origen",
    )
    destino = models.ForeignKey(
        Posicion,
        verbose_name="destino",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="rutas_destino",
    )
    geom = gis_models.LineStringField("trazado", srid=4326, dim=2)
    distancia_m = models.PositiveIntegerField("distancia (m)", default=0)
    duracion_min = models.PositiveSmallIntegerField("duración (min)", default=0)
    accesible = models.BooleanField("accesible", default=True)
    activa = models.BooleanField("activa", default=True)
    creado_en = models.DateTimeField("creado en", auto_now_add=True)

    class Meta:
        db_table = "ruta"
        verbose_name = "ruta"
        verbose_name_plural = "rutas"
        ordering = ["nombre"]

    def __str__(self) -> str:
        return self.nombre


class PasoRuta(models.Model):
    TIPO = [
        ("salida", "Salida"),
        ("recto", "Continuar recto"),
        ("izquierda", "Girar a la izquierda"),
        ("derecha", "Girar a la derecha"),
        ("cruce", "Cruzar"),
        ("llegada", "Llegada"),
    ]

    ruta = models.ForeignKey(
        Ruta, verbose_name="ruta", on_delete=models.CASCADE, related_name="pasos"
    )
    orden = models.PositiveSmallIntegerField("orden", default=1)
    tipo = models.CharField("tipo", max_length=12, choices=TIPO, default="recto")
    instruccion = models.CharField("instrucción", max_length=250)
    distancia_m = models.PositiveIntegerField("distancia (m)", default=0)
    geom = gis_models.PointField(
        "punto de referencia", srid=4326, dim=2, null=True, blank=True
    )

    class Meta:
        db_table = "paso_ruta"
        verbose_name = "paso de ruta"
        verbose_name_plural = "pasos de ruta"
        ordering = ["ruta", "orden"]

    def __str__(self) -> str:
        return f"{self.orden}. {self.instruccion}"


class Recorrido360(models.Model):
    CATEGORIA = [
        ("interior", "Interior"),
        ("exterior", "Exterior"),
        ("aereo", "Aéreo"),
    ]

    nombre = models.CharField("nombre", max_length=150)
    slug = models.SlugField("slug", max_length=150, unique=True)
    descripcion = models.TextField("descripción", blank=True)
    categoria = models.CharField(
        "categoría", max_length=10, choices=CATEGORIA, default="interior"
    )
    imagen = models.CharField("imagen panorámica", max_length=255)
    geom = gis_models.PointField("geometría", srid=4326, dim=2)
    puntos = models.PositiveSmallIntegerField("puntos de interés", default=1)
    activo = models.BooleanField("activo", default=True)
    orden = models.PositiveSmallIntegerField("orden", default=0)

    class Meta:
        db_table = "recorrido_360"
        verbose_name = "recorrido 360"
        verbose_name_plural = "recorridos 360"
        ordering = ["orden", "nombre"]

    def __str__(self) -> str:
        return self.nombre


class Modelo3D(models.Model):
    nombre = models.CharField("nombre", max_length=150)
    slug = models.SlugField("slug", max_length=150, unique=True)
    descripcion = models.TextField("descripción", blank=True)
    archivo = models.CharField("archivo GLB", max_length=255)
    geom = gis_models.PointField("geometría", srid=4326, dim=2)
    plano_pb = models.CharField("plano planta baja", max_length=255, blank=True)
    plano_p1 = models.CharField("plano primer piso", max_length=255, blank=True)
    plano_p2 = models.CharField("plano segundo piso", max_length=255, blank=True)
    activo = models.BooleanField("activo", default=True)
    orden = models.PositiveSmallIntegerField("orden", default=0)

    class Meta:
        db_table = "modelo_3d"
        verbose_name = "modelo 3D"
        verbose_name_plural = "modelos 3D"
        ordering = ["orden", "nombre"]

    def __str__(self) -> str:
        return self.nombre
