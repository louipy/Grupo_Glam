// Foto de cada inmueble en las tarjetas del catálogo (CatalogoCard): una por inmueble, sin
// repetir. Lo comparten el catálogo (/propiedades) y «Propiedades similares» de la ficha.
// El resto de inmuebles: «Fotografías en preparación».
export interface FotoSpec { dir: string; base: string; ws: number[]; fmts: string[]; alt: string }

const STD = { ws: [640, 1280], fmts: ['avif', 'webp', 'jpg'] };

export const fotosCatalogo: Record<string, FotoSpec> = {
  'DEMO-01': { dir: 'destacados', base: 'sebucan-edificio', ...STD, alt: 'Edificio residencial en Sebucán' },
  'DEMO-02': { dir: 'destacados', base: 'la-castellana-jardin', ...STD, alt: 'Casa con jardín y piscina en La Castellana' },
  'DEMO-03': { dir: 'destacados', base: 'los-palos-grandes-interior', ...STD, alt: 'Salón luminoso en Los Palos Grandes' },
  'DEMO-04': { dir: 'destacados', base: 'altamira-terraza', ...STD, alt: 'Terraza con vista al Ávila en Altamira' },
  'DEMO-05': { dir: 'complementario', base: 'salon-provisional', ws: [960, 1920], fmts: ['jpg'], alt: 'Salón amueblado con cortinas mostaza' },
  'DEMO-07': { dir: 'complementario', base: 'edificio-torre', ...STD, alt: 'Torre residencial en Chuao' },
  'DEMO-13': { dir: 'complementario', base: 'salon-interior', ...STD, alt: 'Salón con piso de mármol y vista a la montaña' },
};

// Enlace a la ficha de un inmueble (mismo formato que getStaticPaths de propiedad/[slug].astro).
export const slugFicha = (p: { operacion: string; tipo: string; zonaSlug: string; ref: string }) =>
  `${p.operacion}-${p.tipo}-${p.zonaSlug}-${p.ref.toLowerCase()}`;
