// robots.txt. En el dominio propio deja indexar todo menos los prototipos internos; la vista
// previa de GitHub Pages (build con base /Grupo_Glam) no se indexa nunca.
import type { APIRoute } from 'astro';

export const GET: APIRoute = ({ site }) => {
  const preview = import.meta.env.BASE_URL !== '/';
  const body = preview
    ? 'User-agent: *\nDisallow: /\n'
    : `User-agent: *\nDisallow: /preview/\nDisallow: /lab/\n\nSitemap: ${new URL('/sitemap.xml', site).href}\n`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
