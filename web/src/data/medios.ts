// Medios pesados que no caben en el alojamiento estático de Cloudflare (máx. 25 MiB por archivo):
// los vídeos del hero (25-76 MiB). En producción se sirven desde R2 definiendo PUBLIC_MEDIA_BASE
// al compilar (scripts/build-cloudflare.mjs); sin ella salen de public/hero/, como siempre
// (dev en localhost y vista previa de GitHub Pages).
// Los pósteres y las imágenes pequeñas de public/hero/ siguen saliendo del propio sitio.
const root = import.meta.env.BASE_URL.replace(/\/?$/, '/');
export const VIDEO_HERO_BASE = `${(import.meta.env.PUBLIC_MEDIA_BASE ?? `${root}hero`).replace(/\/$/, '')}/`;
export const videoHero = (f: string) => `${VIDEO_HERO_BASE}${f}`;
