// sitemap.xml: las páginas públicas y todas las fichas. Direcciones sin barra final, como las
// sirve Cloudflare y como las declara el enlace canónico (layouts/Base.astro).
// Al añadir una página en src/pages, súmala a PAGINAS (salvo que lleve noindex).
import type { APIRoute } from 'astro';
import { propiedades, slugFicha } from '../data/propiedades';

const PAGINAS = ['/', '/propiedades', '/contacto', '/nosotros', '/invertir-desde-el-extranjero', '/referidos'];

export const GET: APIRoute = ({ site }) => {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const urls = [...PAGINAS, ...propiedades.map((p) => `/propiedad/${slugFicha(p)}`)]
    .map((r) => new URL(`${base}${r}`.replace(/(.)\/$/, '$1'), site).href);
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url><loc>${u}</loc></url>`)
    .join('\n')}\n</urlset>\n`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
