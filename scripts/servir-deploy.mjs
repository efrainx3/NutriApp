#!/usr/bin/env node
/**
 * Servidor estático de un solo origen para la carpeta deploy/ (puerto 8080 por defecto).
 * - / y rutas SPA -> deploy/shell/
 * - /mfe/... -> deploy/mfe/...
 * Incluye CSP de ejemplo y Cache-Control: no-cache para federation.manifest.json.
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DEPLOY_DIR = path.join(ROOT, 'deploy');
const SHELL_DIR = path.join(DEPLOY_DIR, 'shell');
const PORT = Number(process.env.PORT ?? 8080);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.map': 'application/json; charset=utf-8',
};

const CSP_HEADER = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' blob:",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "connect-src 'self'",
  "font-src 'self'",
].join('; ');

function resolverArchivo(urlPath) {
  const limpio = decodeURIComponent(urlPath.split('?')[0]);

  // Remotos federados bajo /mfe/...
  if (limpio.startsWith('/mfe/')) {
    const candidato = path.normalize(path.join(DEPLOY_DIR, limpio));
    if (!candidato.startsWith(DEPLOY_DIR)) {
      return { status: 403, archivo: null };
    }
    if (fs.existsSync(candidato) && fs.statSync(candidato).isFile()) {
      return { status: 200, archivo: candidato, esManifiesto: false, esRemoto: true };
    }
    return { status: 404, archivo: null };
  }

  // Archivos del shell
  const rutaRelativa = limpio === '/' ? 'index.html' : limpio.replace(/^\/+/, '');
  const candidatoShell = path.normalize(path.join(SHELL_DIR, rutaRelativa));
  if (!candidatoShell.startsWith(SHELL_DIR)) {
    return { status: 403, archivo: null };
  }

  if (fs.existsSync(candidatoShell) && fs.statSync(candidatoShell).isFile()) {
    return {
      status: 200,
      archivo: candidatoShell,
      esManifiesto: rutaRelativa === 'federation.manifest.json' || rutaRelativa === 'index.html',
      esRemoto: false,
    };
  }

  // Fallback SPA solo para rutas sin extensión (ej. /login, /profesional, /paciente/hoy)
  if (!path.extname(limpio)) {
    const indexHtml = path.join(SHELL_DIR, 'index.html');
    if (fs.existsSync(indexHtml)) {
      return { status: 200, archivo: indexHtml, esManifiesto: true, esRemoto: false };
    }
  }

  return { status: 404, archivo: null };
}

const server = http.createServer((req, res) => {
  const resultado = resolverArchivo(req.url ?? '/');

  res.setHeader('Content-Security-Policy', CSP_HEADER);
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (resultado.status !== 200 || !resultado.archivo) {
    res.writeHead(resultado.status, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(resultado.status === 404 ? 'No encontrado' : 'Acceso denegado');
    return;
  }

  const ext = path.extname(resultado.archivo).toLowerCase();
  const contentType = MIME_TYPES[ext] ?? 'application/octet-stream';
  const cacheControl = resultado.esManifiesto
    ? 'no-cache, no-store, must-revalidate'
    : resultado.esRemoto
      ? 'public, max-age=31536000, immutable'
      : 'public, max-age=3600';

  res.writeHead(200, {
    'Content-Type': contentType,
    'Cache-Control': cacheControl,
  });
  fs.createReadStream(resultado.archivo).pipe(res);
});

server.listen(PORT, () => {
  console.log(`NutriRuta deploy server escuchando en http://localhost:${PORT}`);
  console.log(`  Shell:   http://localhost:${PORT}/`);
  console.log(`  Remotos: http://localhost:${PORT}/mfe/...`);
});
