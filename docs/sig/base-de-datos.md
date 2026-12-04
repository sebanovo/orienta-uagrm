# Base de datos SIG — Orienta UAGRM

Documento de planificación del esquema PostGIS. Todo el proyecto trabaja en
**WGS84 / EPSG:4326** y usa índices **GiST** sobre cada columna geométrica.

## 1. Objetivos de diseño

- Guardar **puntos, líneas y (multi)polígonos** sin duplicar tablas.
- Separar el catálogo de **capas y simbología** de los datos geográficos.
- Soportar **zonas de monitoreo** (polígonos) y **posiciones** (puntos).
- Permitir capas de **líneas** (rutas) y **multipolígonos** (edificios, canchas).
- Mantener compatibilidad con el visor Leaflet y con GeoJSON.
- Crear el **administrador por defecto** desde variables de entorno.

## 2. Diagrama entidad-relación

```mermaid
erDiagram
    ESTILO ||--o{ CAPA : "simbología"
    ESTILO ||--o{ ELEMENTO_MAPA : "estilo propio"
    CAPA ||--o{ ELEMENTO_MAPA : "agrupa"
    CAPA ||--o{ POSICION : "colorea/agrupa"
    POSICION ||--o{ RUTA : "origen/destino"
    RUTA ||--o{ PASO_RUTA : "pasos"
    AUTH_USER ||--|| PERFIL_USUARIO : "perfil"
    AUTH_USER ||--o| POSICION_USUARIO : "posición en vivo"
    PERFIL_USUARIO }o--o| CAPA : "capa asignada"

    ESTILO {
        int id PK
        string nombre
        string color
        string color_relleno
        decimal opacidad
        int grosor
        string patron
    }
    CAPA {
        int id PK
        string codigo UK
        string nombre
        string slug UK
        string tipo_geometria
        string grupo
        bool activa
        int orden
        int estilo_id FK
    }
    ELEMENTO_MAPA {
        int id PK
        string nombre
        string codigo_externo UK
        string categoria
        geometry geom "SRID 4326"
        jsonb propiedades
        int capa_id FK
        int estilo_id FK
    }
    ZONA_MONITOREO {
        int id PK
        string codigo UK
        string nombre
        polygon geom "SRID 4326"
        string tipo
        string color
    }
    POSICION {
        int id PK
        string codigo UK
        string nombre
        point geom "SRID 4326"
        string categoria
        string horario
        image foto "MEDIA_ROOT/posiciones"
        jsonb servicios
        bool es_actual
        int capa_id FK
    }
    RUTA {
        int id PK
        string slug UK
        linestring geom "SRID 4326"
        int origen_id FK
        int destino_id FK
        int distancia_m
        int duracion_min
    }
    PASO_RUTA {
        int id PK
        int ruta_id FK
        int orden
        string instruccion
        int distancia_m
        point geom
    }
    PERFIL_USUARIO {
        int id PK
        int usuario_id FK
        string rol
        int capa_id FK
        bool activo
    }
    POSICION_USUARIO {
        int id PK
        int usuario_id FK
        point geom "SRID 4326"
        decimal precision_m
        bool compartiendo
        datetime actualizado_en
    }
```

## 3. Catálogo de tablas

| Tabla | Propósito | Geometría | Índice |
|---|---|---|---|
| `estilo` | Colores, relleno, opacidad, grosor, patrón e icono | — | PK |
| `capa` | 22 capas del proyecto + datos base; código, grupo, tipo | — | PK, UK `codigo`, UK `slug` |
| `mapa_base` | Teselas raster / imágenes de mapa (OSM, Esri) | — | PK, UK `slug` |
| `zona_monitoreo` | Polígonos de campus, módulos o áreas operativas | `POLYGON, 4326` | **GiST** |
| `posicion` | Puntos de interés, accesos y posiciones GPS | `POINT, 4326` | **GiST** |
| `posicion.foto` | Fotografía editable de la FUP/POI (`ImageField`) | archivo en `MEDIA_ROOT` | media |
| `elemento_mapa` | Edificios, aulas, canchas, líneas y multipolígonos | `GEOMETRY, 4326` | **GiST** |
| `ruta` | Trazados de navegación | `LINESTRING, 4326` | **GiST** |
| `paso_ruta` | Instrucciones paso a paso | `POINT, 4326` (opcional) | GiST |
| `recorrido_360` | Puntos de recorridos inmersivos | `POINT, 4326` | GiST |
| `modelo_3d` | Ubicación y archivo GLB del edificio | `POINT, 4326` | GiST |
| `perfil_usuario` | Rol, capa asignada y estado del usuario | — | PK, FK |
| `posicion_usuario` | Última posición compartida por WebSocket | `POINT, 4326` | **GiST** |

> `elemento_mapa.geom` es un `GeometryField` genérico: admite `POINT`,
> `LINESTRING`, `POLYGON` y `MULTIPOLYGON`. Para las capas con geometría
> estricta se usan los campos tipados `zona_monitoreo.geom` (Polygon) y
> `posicion.geom` (Point), tal como pide el proyecto.

## 4. Índices GiST

GeoDjango crea automáticamente un índice GiST para cada campo con
`spatial_index=True` (valor por defecto). Los índices reales son:

```text
zona_monitoreo_geom_a78fbbb2_id  USING gist (geom)
posicion_geom_d276b937_id        USING gist (geom)
elemento_mapa_geom_433a00c6_id   USING gist (geom)
ruta_geom_7566b40e_id            USING gist (geom)
posicion_usuario_geom_*           USING gist (geom)
```

Verificación:

```sql
SELECT tablename, indexname, indexdef
FROM pg_indexes
WHERE tablename IN ('zona_monitoreo', 'posicion', 'elemento_mapa', 'ruta')
  AND indexdef ILIKE '%USING gist%';
```

Se añadieron además índices B-tree para filtros frecuentes:

```text
elemento_mapa: (activo, capa)  → elem_activo_capa_idx
elemento_mapa: (categoria)     → elem_categoria_idx
capa: UNIQUE (codigo), UNIQUE (slug)
posicion: UNIQUE (codigo)
```

## 5. Reglas de negocio y datos

- **SRID único:** todas las geometrías se guardan en 4326; nunca se mezclan
  grados y metros en la misma columna.
- **Áreas y longitudes:** se calculan reproyectando a UTM 20S (EPSG:32720),
  porque el área en grados no es métrica. Ejemplo: `area_m2` y `longitud_m` en
  `ElementoMapa`.
- **Edificios:** se importan desde `uagrm_edificios.geojson` (264 features;
  199 dentro del campus). Se excluye el polígono del campus, que se usa como
  `zona_monitoreo`.
- **FUP:** el punto de `capa07_fup.geojson` se guarda en `posicion` (código
  `FUP`) y se asocia a la capa 7.
- **Capas oficiales:** las 22 capas del proyecto se siembran desde
  `seed_sig` con su grupo responsable y color.
- **Rutas:** `ruta.geom` es una `LineString`; los pasos se guardan en
  `paso_ruta` para la guía por voz.
- **Modelo 3D:** `modelo_3d.archivo` apunta al GLB servido por el frontend;
  `plano_pb`, `plano_p1` y `plano_p2` apuntan a los PDF de plantas (el FUP
  tiene planta baja y primer piso; `plano_p2` queda vacío). Referencia:
  `docs/sig/pdf/FUP_Planos_Completos.pdf`.

## 6. Consultas espaciales de ejemplo

```sql
-- Edificios dentro de 300 m de la FUP
SELECT e.nombre
FROM elemento_mapa e
JOIN posicion p ON p.codigo = 'FUP'
WHERE ST_DWithin(e.geom::geography, p.geom::geography, 300);

-- Zona que contiene un punto
SELECT z.nombre
FROM zona_monitoreo z
WHERE ST_Contains(z.geom, ST_SetSRID(ST_MakePoint(-63.1925445, -17.7743915), 4326));

-- Área del campus en m²
SELECT nombre, ROUND(ST_Area(ST_Transform(geom, 32720))::numeric, 2) AS area_m2
FROM zona_monitoreo;

-- Ruta con sus pasos
SELECT r.nombre, p.orden, p.instruccion, p.distancia_m
FROM ruta r
JOIN paso_ruta p ON p.ruta_id = r.id
ORDER BY r.id, p.orden;
```

## 7. Administrador por defecto

Las credenciales **no se escriben en el código**: se leen del `.env` de la raíz.

```env
DJANGO_SUPERUSER_USERNAME=admin
DJANGO_SUPERUSER_EMAIL=admin@uagrm.edu.bo
DJANGO_SUPERUSER_PASSWORD=...
```

El entrypoint ejecuta, después de migrar:

```bash
python manage.py ensure_superuser
python manage.py seed_sig
```

`ensure_superuser` es idempotente: crea el usuario si no existe, asegura
`is_staff`/`is_superuser` y su `PerfilUsuario` con rol `administrador`. No
sobrescribe la contraseña salvo que se ejecute con `--reset-password`.

## 8. Siembra e idempotencia

```bash
# Primera carga (la ejecuta el entrypoint)
python manage.py seed_sig

# Recargar datos espaciales sin tocar usuarios
python manage.py seed_sig --force
```

`seed_sig --force` elimina elementos, zonas, posiciones, rutas, recorridos y
modelos; **no borra usuarios ni perfiles**. Las capas y estilos se actualizan por
`codigo`/`nombre`, conservando sus IDs.

## 9. Volumen inicial

| Entidad | Registros |
|---|---|
| Capas | 22 |
| Edificios / elementos | 199 |
| Zonas de monitoreo | 2 |
| Posiciones / POI | 6 |
| Rutas | 1 (con 6 pasos) |
| Recorridos 360 | 5 |
| Modelos 3D | 1 (FUP) |
| Usuarios demo (solo `DEBUG`) | 6 + administrador |

## 10. API que consume este esquema

| Endpoint | Datos |
|---|---|
| `GET /api/mapa/` | capas, GeoJSON de elementos/posiciones/zonas, rutas, tours, modelos, basemaps, recursos, estadísticas |
| `GET /api/recursos/` | URLs de imágenes, GLB y planos servidos por el backend |
| `GET /api/cercanos/?lat=&lng=&radio=` | elementos/POI dentro de un radio con `distancia_m` |
| `GET /api/zonas/contiene/?lat=&lng=` | zonas de monitoreo que contienen el punto |
| `GET /api/rutas/<slug>/distancia/` | longitud de la ruta calculada en PostGIS |
| `WS /ws/posiciones/` | posiciones de usuarios en vivo (sesión autenticada) |
| `GET /api/capas/` | catálogo de capas |
| `GET /api/estadisticas/` | conteos y accesos rápidos |
| `GET /api/rutas/<slug>/` | ruta y pasos |
| `GET /api/recorridos/` | recorridos 360 |
| `GET /api/modelos/` | modelos 3D y planos |
| `POST /api/auth/login/` | token DRF + perfil |
| `GET /api/admin/usuarios/` | usuarios (staff) |
| `GET /api/admin/resumen/` | métricas del panel |

## 11. Archivos: static vs media

| Tipo | Dónde | Servido por |
|---|---|---|
| Imágenes, GLB y PDF fijos del proyecto | `backend/apps/lugares/static/lugares/` | Django staticfiles (dev) / WhiteNoise (prod) |
| Foto de la FUP y futuras subidas | `backend/media/posiciones/` (`Posicion.foto`) | Django media (dev) / Nginx `alias` (prod) |

`seed_sig` copia `fup-fachada.jpg` desde static a media para que la foto pueda
reemplazarse desde el admin sin tocar el código. Las URLs se generan con el
storage de Django (`static()` y `FieldFile.url`) y se exponen en
`/api/recursos/`; el frontend nunca hardcodea rutas de archivos.

La migración `0004_migrar_assets_a_static` reescribe las rutas antiguas
(`/assets/...`, `/modelos/...`, `/planos/...`) de bases de datos ya sembradas,
así que un despliegue existente no necesita `seed_sig --force` para actualizar
las URLs.

Volúmenes:

- `docker-compose.dev.yml`: `media_data:/app/media`.
- `docker-compose.prod.yml`: `media_data:/app/media` en backend y
  `media_data:/var/www/media:ro` en Nginx.
- `.env`: no contiene rutas absolutas de assets; solo la configuración de la API.
