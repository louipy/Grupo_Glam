// Build de producción para Cloudflare: el mismo que `astro build`, pero con fotos y vídeos
// servidos desde R2. MEDIA_ORIGIN permite probar con otro origen (p. ej. la URL r2.dev del bucket).
import { spawnSync } from 'node:child_process';
import { rmSync } from 'node:fs';

const origin = (process.env.MEDIA_ORIGIN || 'https://media.grupoglaminmobiliaria.com').replace(/\/$/, '');
const env = {
  ...process.env,
  PUBLIC_FOTOS_BASE: `${origin}/inmuebles`,
  PUBLIC_MEDIA_BASE: `${origin}/hero`,
};
delete env.PAGES_BASE; // producción: dominio propio, en la raíz

console.log(`[build-cloudflare] medios desde ${origin}`);
rmSync('dist', { recursive: true, force: true });
const r = spawnSync(process.execPath, ['node_modules/astro/astro.js', 'build'], { stdio: 'inherit', env });
process.exit(r.status ?? 1);
