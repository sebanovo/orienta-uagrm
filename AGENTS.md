# AGENTS.md

Convenciones del proyecto **orienta-uagrm**:

- Backend (`backend`, Django + GeoDjango + DRF): capas Service/Selector — ver [`docs/backend-architecture.md`](docs/backend-architecture.md).
- Frontend (`frontend`, React + TypeScript + Vite): Feature-Sliced Design — ver [`docs/frontend-architecture.md`](docs/frontend-architecture.md).
- Base de datos SIG (PostGIS, WGS84, GiST, capas/estilos): ver [`docs/sig/base-de-datos.md`](docs/sig/base-de-datos.md).
- Datos espaciales: PostGIS, geometrías en WGS84 (EPSG:4326), mapa Leaflet y modelo 3D Three.js.

Al crear o modificar código, respeta las convenciones descritas en esos documentos.
