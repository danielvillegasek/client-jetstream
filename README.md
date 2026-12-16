# client-jetstream

Cliente ligero de Jetstream (Vite + React + Tailwind v4). Misma familia que
`front-jetstream`, sin shell de administración: landing pública + login + estudio
abierto.

## Desarrollo

```sh
npm install
npm run dev
```

- App: http://localhost:5174
- Proxy `/api` → `http://localhost:5150` (`VITE_API_PROXY` para override)

## Ramas

| Rama | Contenido |
|---|---|
| `main` | Landing + login + home autenticado básico |
| `master-module-digital-events` | Estudio Canva/Stitch en `/app` (eventos + plantillas, **sin sidebar**) |

En esta rama, tras el login abres un lienzo superior (top bar + grid) al estilo
Canva / Google Stitch: pestañas Eventos / Plantillas, búsqueda y botón Crear.
