#!/usr/bin/env node
// Arma el sitio y lo publica en Cloudflare:
//   npm run publicar
// 1. Sube a R2 los videos nuevos o cambiados, sin recomprimirlos.
// 2. Sube el sitio a Cloudflare Pages.
// 3. Guarda los cambios en GitHub.
// Los videos en alta van en la carpeta "portfolio-videos-alta", al lado de esta, con la misma ruta que
// usa el sitio (ej. proyectos/casa-foa/video.mp4). Los livianos pueden ir en public/.
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ALTA = path.resolve(RAIZ, '..', 'portfolio-videos-alta');
const PUBLICO = path.join(RAIZ, 'public');
const REGISTRO = path.join(RAIZ, '.videos-subidos.json');
const BUCKET = 'portfolio-videos';
const PROYECTO = 'gonzalezfranco';
const MB = 1024 * 1024;
const correr = (cmd, args) => execFileSync(cmd, args, { cwd: RAIZ, stdio: 'inherit' });
const wrangler = (args) => correr('npx', ['-y', 'wrangler@4', ...args]);

const videosDe = (base, dir = '') =>
  !fs.existsSync(path.join(base, dir))
    ? []
    : fs.readdirSync(path.join(base, dir), { withFileTypes: true }).flatMap((e) => {
        const rel = path.posix.join(dir, e.name);
        if (e.isDirectory()) return videosDe(base, rel);
        return /^[^.].*\.(mp4|webm|mov)$/i.test(e.name) ? [rel] : [];
      });
const huella = (archivo) => {
  const h = crypto.createHash('md5');
  const fd = fs.openSync(archivo);
  const b = Buffer.alloc(8 * MB);
  for (let n; (n = fs.readSync(fd, b)); ) h.update(b.subarray(0, n));
  fs.closeSync(fd);
  return h.digest('hex');
};

console.log('\n1/3 Revisando los videos…\n');
const subidos = fs.existsSync(REGISTRO) ? JSON.parse(fs.readFileSync(REGISTRO, 'utf8')) : {};
// Si un video está en las dos carpetas, vale el de alta
const videos = new Map([...videosDe(PUBLICO).map((v) => [v, PUBLICO]), ...videosDe(ALTA).map((v) => [v, ALTA])]);
for (const [rel, base] of videos) {
  const archivo = path.join(base, rel);
  const { size, mtimeMs } = fs.statSync(archivo);
  const antes = subidos[rel];
  if (antes?.size === size && antes.mtimeMs === mtimeMs) continue;
  const md5 = huella(archivo);
  if (antes?.md5 !== md5) {
    if (size > 300 * MB) throw new Error(`${rel} pesa más de 300 MB: hay que subirlo a R2 en partes.`);
    const tipo = { '.webm': 'video/webm', '.mov': 'video/quicktime' }[path.extname(rel).toLowerCase()] ?? 'video/mp4';
    wrangler(['r2', 'object', 'put', `${BUCKET}/${rel}`, '--file', archivo, '--content-type', tipo, '--cache-control', 'public, max-age=604800', '--remote']);
  }
  subidos[rel] = { size, mtimeMs, md5 };
  fs.writeFileSync(REGISTRO, JSON.stringify(subidos, null, 2));
}

console.log('\n2/3 Armando y subiendo el sitio…\n');
correr('npx', ['astro', 'build']);
wrangler(['pages', 'deploy', 'dist', '--project-name', PROYECTO, '--branch', 'main', '--commit-dirty=true']);

console.log('\n3/3 Guardando una copia en GitHub…\n');
const git = (args) => correr('git', ['-c', 'user.name=Franco Gonzalez', '-c', 'user.email=publicar@localhost', ...args]);
git(['add', '-A']);
git(['commit', '-q', '--allow-empty', '-m', `Cambios del sitio ${new Date().toISOString().slice(0, 16).replace('T', ' ')}`]);
git(['push', '-q', 'origin', 'HEAD']);

console.log('\n✓ Listo. El sitio está actualizado.\n');
