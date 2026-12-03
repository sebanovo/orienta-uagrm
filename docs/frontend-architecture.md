# Arquitectura del Frontend — `orienta-uagrm` (React + Vite + FSD)

> Convenciones de arquitectura. El stack actual es React 19 + TypeScript + Vite,
> Tailwind CSS, Leaflet, react-leaflet, axios y react-router-dom. El estado
> global (sesión) usa zustand. Fuente Inter e íconos Material Symbols, sin CDN.

## 1. Motivación

A medida que crece una SPA, organizar el código por **tipo técnico** (`components/`,
`services/`, `models/`) dispersa una misma funcionalidad en muchas carpetas y genera
dependencias cruzadas difíciles de seguir.

El frontend adopta **Feature-Sliced Design (FSD)**: se organiza por **responsabilidad y
nivel de abstracción**, con una **regla estricta de dependencias** entre capas. Esto hace que
cada funcionalidad sea aislada, testeable y reemplazable.

Proyecto: **React 19 + TypeScript + Vite** con **Tailwind CSS**, **Leaflet**
(`react-leaflet`) y `axios` (HTTP). `react-router-dom` (rutas en `app/AppRouter.tsx`).
`zustand` guarda la sesión (`entities/sesion/store.ts`).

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
├── app/                  # App, AppRouter, RootLayout y styles/index.css
├── pages/                # home, mapa, recorrido, login, en-desarrollo, no-encontrada
├── widgets/
│   ├── site-header/      # marca, navegación y menú móvil
│   ├── hero-campus/      # portada con buscador y filtros
│   ├── quick-access/     # accesos por categoría
│   ├── featured-map/     # acceso destacado al mapa
│   ├── login-brand/      # panel de marca del login
│   ├── visor-mapa/       # mapa Leaflet y controles
│   ├── panel-visor/      # panel derecho y ficha
│   ├── visor-edificio/   # plano y 360
│   └── health-status/    # consulta /api/health/ (hoy sin uso en pantalla)
├── features/
│   ├── buscar-lugar/     # buscador por texto y voz
│   ├── filtrar-capas/    # chips de filtro
│   ├── navegar-ruta/     # simulación, voz, banner e itinerario
│   └── iniciar-sesion/   # formulario de login + api.ts
├── entities/
│   ├── categoria/ filtro/ campus/  # tipos y constantes
│   ├── edificio/ ruta/ recorrido/  # datos de public/data
│   ├── sesion/           # store.ts (zustand)
│   └── health/           # types.ts + api.ts
└── shared/
    ├── ui/ lib/ test/    # componentes base, utilidades y setup de pruebas
    ├── api/              # http.ts (axios)
    └── config/           # env.ts (VITE_*)
```

---

## 5. Convenciones

- Componentes de **función** + hooks; estado global con **zustand** (`store.ts` por entidad).
- **HTTP solo** en `entities/*/api.ts` o `features/*/api.ts`; el cliente axios vive en
  `shared/api/http.ts` e inyecta el `Bearer` token (excluyendo login/registro).
- **Datos del servidor** vía `api.ts`; **estado** en `store.ts`.
- **UI reutilizable** en `shared/ui` (Radix + `class-variance-authority` + Tailwind).
- Rutas en `app/AppRouter.tsx`; rutas privadas protegidas con `RequireAuth`.
- Evitar `../../../`; usar el alias **`@/`**.
- Sin lógica de negocio en los componentes de presentación: usar stores/API.

---

## 6. Alias de paths

Definido en `tsconfig.app.json` y `vite.config.ts`:

```json
{
  "compilerOptions": {
    "paths": { "@/*": ["./src/*"] }
  }
}
```

---

## 7. Entorno y proxy

`vite.config.ts` carga el `.env` de **la raíz del proyecto** (`envDir: '..'`) y
define proxies hacia el backend:

- `/api`, `/admin`, `/static`, `/media` → `VITE_API_PROXY_TARGET`
  (`http://localhost:8000` en local, `http://backend:8000` en Docker).

La app usa base relativa (`/api`), así que funciona igual tras el proxy de Vite
(dev) y tras Nginx (prod), sin CORS. El único `.env` del repositorio está en la
raíz; no se crean `.env` dentro de `frontend/` ni `backend/`.

---

## 8. Referencias

- Feature-Sliced Design — <https://feature-sliced.design/>
- React — <https://react.dev/>
- Vite — <https://vite.dev/>
