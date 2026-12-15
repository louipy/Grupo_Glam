# Grupo Glam Inmobiliaria · sitio web

Sitio de Grupo Glam Inmobiliaria (Caracas), hecho con [Astro 5](https://astro.build) y Tailwind CSS 4.
Todo el código está en `web/`.

## Arrancar en local

```bash
cd web
pnpm install      # o: npm install
pnpm dev          # http://localhost:4321/
```

Otros comandos, siempre desde `web/`: `pnpm build` (compila a `dist/`), `pnpm preview` y `pnpm check`.

## Páginas

| Ruta | Archivo |
|---|---|
| `/` | `src/pages/index.astro` |
| `/propiedades` | `src/pages/propiedades/index.astro` |
| `/propiedad/<slug>` | `src/pages/propiedad/[slug].astro` |
| `/invertir-desde-el-extranjero` | `src/pages/invertir-desde-el-extranjero.astro` |
| `/referidos` | `src/pages/referidos.astro` |
| `/nosotros` | `src/pages/nosotros.astro` |
| `/contacto` | `src/pages/contacto.astro` |

Contáctanos, Invertir y Referidos tienen su CSS en `src/styles/` y su comportamiento en `src/scripts/`,
con el mismo nombre que la página. `/invertir-desde-el-extranjero` y `/referidos` llevan `noindex`.

## Dónde está cada cosa

- `src/components/`: piezas compartidas. `HeroNav` es la navegación de toda la web y `NavFranja` su
  fondo sobre las secciones claras.
- `src/data/`: formularios (`contactoForms.ts`) e inmuebles de ejemplo (`propiedades.sample.ts`).
- `public/`: imágenes y vídeo, por sección. `public/preview/` son prototipos sueltos.
- `scripts/rewrite-base.mjs`: tras compilar, añade la subruta de GitHub Pages a las rutas del HTML. No
  toca el CSS externo: los fondos de un `.css` se pasan como variables desde la página (ver
  `referidos.astro`).

## Ramas y despliegue

- `main` se publica sola en GitHub Pages con cada push (`.github/workflows/deploy.yml`).
- `rediseno-home` es la rama de trabajo del rediseño.
