// INMUEBLES REALES (dic-2026), migrados de grupoinmueblesglam.com. El JSON lo genera
// _trabajo_propiedades/herramientas/generar.py (repo privado): datos de la web anterior + textos
// redactados para esta web + fotos reescaladas. Lo que un inmueble no tiene no viene (nunca «—»).
import datos from './propiedades.json';

export interface Propiedad {
  ref: string;                // código del inmueble en Wasi
  operacion: 'venta' | 'alquiler';
  tipo: 'apartamento' | 'casa' | 'edificio' | 'local' | 'oficina' | 'terreno' | 'galpon' | 'empresa';
  zona: string;
  zonaSlug: string;
  municipio?: string;         // solo en Caracas
  ciudad: string;
  precio: number | null;      // US$
  aConsultar: boolean;
  area?: number;              // m² de construcción (en terrenos, los de la parcela)
  terreno?: number;           // m² de parcela, si además hay construcción
  habitaciones?: number;
  banos?: number;
  banosMas?: boolean;         // «más de N»
  puestos?: number;
  titulo: string;
  destacado: boolean;
  calle?: string;
  lat?: number;
  lng?: number;
  ubicacion?: 'exacta' | 'zona';   // 'zona' = el anuncio solo publica un radio aproximado
  planta?: boolean;
  pozo?: boolean;
  frase?: string;
  descripcion?: string[];
  piso?: string;
  ano?: number;
  nuevo?: boolean;
  condominio?: number;        // US$ al mes
  caracteristicas: { inmueble: string[]; edificio: string[]; zona: string[] };
  fotos: [string, number, number][];   // [número, ancho, alto] de la versión grande; la 1.ª es la portada
  oculta?: string;            // motivo por el que no se publica todavía
}

/** Todos los migrados, incluidos los que esperan confirmación del cliente. */
export const todas = datos as unknown as Propiedad[];
/** Los que se publican. */
export const propiedades = todas.filter((p) => !p.oculta);

// ------------------------------------------------------------------ Fotos
// Viven en public/inmuebles/<ref>/ (1-2 GB: fuera de git). Para servirlas desde un almacenamiento
// externo basta con definir PUBLIC_FOTOS_BASE al compilar.
//   <nn>-s (640 px) · <nn>-m (1280 px) · <nn>-l (lado mayor 2560 px, solo AVIF)
//   portada-1280/1920/2560/3840.avif y portada-1920.jpg: la foto de la portada de la ficha.
const root = import.meta.env.BASE_URL.replace(/\/?$/, '/');
export const FOTOS_BASE = (import.meta.env.PUBLIC_FOTOS_BASE ?? `${root}inmuebles`).replace(/\/$/, '');
export const fotoUrl = (ref: string, n: string, s: string, ext: 'avif' | 'jpg') => `${FOTOS_BASE}/${ref}/${n}-${s}.${ext}`;
export const fotoSet = (ref: string, n: string, ext: 'avif' | 'jpg', w = 2560) =>
  [`${fotoUrl(ref, n, 's', ext)} 640w`, `${fotoUrl(ref, n, 'm', ext)} 1280w`, ext === 'avif' && w > 1280 ? `${fotoUrl(ref, n, 'l', ext)} ${w}w` : '']
    .filter(Boolean).join(', ');

export interface FotoTarjeta { avif: string; jpg: string; src: string; alt: string }
export const fotoTarjeta = (p: Propiedad): FotoTarjeta | undefined => {
  const f = p.fotos[0];
  return f && { avif: fotoSet(p.ref, f[0], 'avif', f[1]), jpg: fotoSet(p.ref, f[0], 'jpg'), src: fotoUrl(p.ref, f[0], 's', 'jpg'), alt: p.titulo };
};
export const portadaSet = (ref: string) => [1280, 1920, 2560, 3840].map((w) => `${fotoUrl(ref, 'portada', String(w), 'avif')} ${w}w`).join(', ');

// ------------------------------------------------------------------ Textos
export const slugFicha = (p: Propiedad) => `${p.operacion}-${p.tipo}-${p.zonaSlug}-${p.ref}`;
export const TIPO: Record<Propiedad['tipo'], string> = {
  apartamento: 'Apartamento', casa: 'Casa', edificio: 'Edificio', local: 'Local', oficina: 'Oficina',
  terreno: 'Terreno', galpon: 'Galpón', empresa: 'Empresa',
};
/** 1300 → «1.300 m²»; a partir de 10 hectáreas, «250 ha». */
export const areaES = (m2: number) =>
  m2 >= 100000 ? `${Math.round(m2 / 10000).toLocaleString('de-DE')} ha` : `${Math.round(m2).toLocaleString('de-DE')} m²`;
/** «Sebucán, Caracas»; «Guarenas» cuando la zona y la ciudad son lo mismo. */
export const lugarES = (p: Propiedad) => (p.zona === p.ciudad ? p.zona : `${p.zona}, ${p.ciudad}`);

/** Parecidos: misma operación y, dentro de ella, por tipo, cercanía y precio. */
export function similaresDe(p: Propiedad, n = 5): Propiedad[] {
  const viv = (t: string) => (t === 'apartamento' || t === 'casa' ? 1 : 0);
  const nota = (x: Propiedad) => {
    let s = 0;
    if (x.operacion !== p.operacion) s += 100;
    if (x.tipo !== p.tipo) s += viv(x.tipo) === viv(p.tipo) ? 6 : 30;
    if (x.zona !== p.zona) s += p.lat && x.lat ? Math.min(12, 2 + Math.hypot(x.lat - p.lat, x.lng! - p.lng!) * 111) : 8;
    if (p.precio && x.precio) s += Math.min(10, Math.abs(Math.log(x.precio / p.precio)) * 4);
    if (!x.fotos.length) s += 50;
    return s;
  };
  return propiedades.filter((x) => x.ref !== p.ref).map((x) => [nota(x), x] as const).sort((a, b) => a[0] - b[0]).slice(0, n).map((x) => x[1]);
}
