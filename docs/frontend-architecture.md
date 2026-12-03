# Arquitectura del Frontend — `orienta-uagrm` (React + Vite + FSD)

> Convenciones de arquitectura. El stack actual es React 19 + TypeScript + Vite,
> Tailwind CSS, Leaflet, react-leaflet y axios. Todavía no hay router ni estado
> global: se agregan cuando el proyecto los necesite.

## 1. Motivación

A medida que crece una SPA, organizar el código por **tipo técnico** (`components/`,
`services/`, `models/`) dispersa una misma funcionalidad en muchas carpetas y genera
dependencias cruzadas difíciles de seguir.

El frontend adopta **Feature-Sliced Design (FSD)**: se organiza por **responsabilidad y
nivel de abstracción**, con una **regla estricta de dependencias** entre capas. Esto hace que
cada funcionalidad sea aislada, testeable y reemplazable.

Proyecto: **React 19 + TypeScript + Vite** con **Tailwind CSS**, **Leaflet**
(`react-leaflet`), **Three.js** (`@types/three`), **Lucide** (iconos),
**React Router** y `axios` (HTTP). No se usa estado global externo: la sesión
vive en un Context y el payload del mapa en una caché dentro de `entities/map`.

---

## 2. Capas (de arriba hacia abajo)

| Capa | Rol | Puede importar de |
|------|-----|-------------------|
| `app` | Bootstrap, providers, router | todas las capas inferiores |
| `pages` | Pantallas asociadas a una ruta | `widgets`, `features`, `entities`, `shared` |
| `widgets` | Bloques de UI grandes y autónomos (layout, editor 3D) | `features`, `entities`, `shared` |
| `features` | Interacciones del usuario / casos de uso (login, pagar, guardar) | `entities`, `shared` |
| `entities` | Entidades de negocio (modelo, UI, API, store) | `shared` |
| `shared` | Reutilizable y sin lógica de negocio (UI kit, lib, api base, config) | — |

**Regla de oro:** una capa **solo** importa de capas **estrictamente inferiores**. Nunca al
revés, y nunca entre slices hermanos de la misma capa.

---

## 3. Estructura de un slice

Cada slice (carpeta dentro de una capa) expone su interior mediante segmentos:

```text
features/auth/
├── ui/           # componentes React de la feature
├── model/        # estado (zustand), tipos
├── api/          # llamadas HTTP de la feature
├── lib/          # helpers internos
└── index.ts      # API pública (punto de import recomendado)
```

Reglas:

- Un slice no importa a otro de su misma capa; si comparten algo, baja ese algo a `entities`
  o `shared`.
- Importar un slice por su `index.ts` cuando exista.

---

## 4. Estructura actual

```text
src/
├── app/                    # App.tsx (router), styles/index.css
├── pages/                  # Home, Mapa, Recorrido 3D, Login, Admin
├── widgets/
│   ├── app-shell/          # header, sidebar, navegación móvil
│   ├── map-view/           # mapa Leaflet con capas y marcadores
│   ├── model-viewer/       # GLB Three.js del Edificio FUP
│   ├── panorama-viewer/    # recorridos 360°
│   └── spatial-query/      # panel de consultas espaciales (radio, zona, distancia)
├── entities/
│   ├── map/                # types, api, useMapa (caché compartida)
│   ├── live/               # WebSocket de posiciones (useLivePositions)
│   ├── session/            # SessionProvider + token DRF + cookie de sesión
│   ├── admin/              # API de usuarios y resumen
│   └── health/             # types + api
└── shared/
    ├── api/                # http.ts (axios + token)
    ├── config/             # env.ts (VITE_*)
    ├── lib/                # cn, formatos
    └── ui/                 # Button, Badge, Modal, Feedback, iconos
```

---

## 5. Convenciones

- Componentes de **función** + hooks; el estado de sesión vive en `entities/session`
  (React Context) y la caché del mapa en `entities/map/useMapa.ts`.
- **HTTP solo** en `entities/*/api.ts`; el cliente axios vive en
  `shared/api/http.ts` e inyecta el token `Authorization: Token …` de DRF.
- **Datos del servidor** vía `api.ts`; el payload del mapa se comparte entre
  páginas con una caché en memoria para no repetir la petición.
- **UI reutilizable** en `shared/ui` (Tailwind + componentes propios).
- Rutas en `app/App.tsx` con React Router; `/admin` redirige a `/login` sin sesión.
- Evitar `../../../`; usar el alias **`@/`**.
- Sin lógica de negocio en los componentes de presentación: usar stores/API.

---

## 6. Alias de paths

Definido en `tsconfig.app.json` y `vite.config.ts`:

```json
{
  "compilerOptions": {
    "baseUrl": ".",
    "paths": { "@/*": ["src/*"] }
  }
}
```

---

## 7. Entorno y proxy

`vite.config.ts` carga el `.env` de **la raíz del proyecto** (`envDir: '..'`) y
define proxies hacia el backend:

- `/api`, `/admin`, `/static`, `/media` → `VITE_API_PROXY_TARGET`
  (`http://localhost:8000` en local, `http://backend:8000` en Docker).
- `/ws` → el mismo backend con `ws: true` (posiciones en vivo).

La app usa base relativa (`/api`), así que funciona igual tras el proxy de Vite
(dev) y tras Nginx (prod), sin CORS. El único `.env` del repositorio está en la
raíz; no se crean `.env` dentro de `frontend/` ni `backend/`.

---

## 8. Referencias

- Feature-Sliced Design — <https://feature-sliced.design/>
- React — <https://react.dev/>
- Vite — <https://vite.dev/>
