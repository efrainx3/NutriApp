#!/usr/bin/env node
/**
 * Ensambla el sitio estático completo para Netlify en dist/shell/.
 *
 * Netlify detecta Angular e instala el plugin @netlify/angular-runtime, que exige
 * que el directorio de publicación sea "dist/<proyecto por defecto>" (aquí "dist/shell",
 * porque el builder de Native Federation no es el builder ":application").
 *
 * Por eso, tras "npm run build:all" y "npm run deploy:inicial", se reemplaza dist/shell/
 * por el contenido de deploy/ con la misma estructura de un solo origen que sirve
 * scripts/servir-deploy.mjs:
 *   dist/shell/            <- deploy/shell/ (shell + federation.manifest.json)
 *   dist/shell/mfe/...     <- deploy/mfe/... (remotos versionados e inmutables)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DEPLOY_DIR = path.join(ROOT, 'deploy');
const SALIDA = path.join(ROOT, 'dist', 'shell');

const shellDir = path.join(DEPLOY_DIR, 'shell');
const mfeDir = path.join(DEPLOY_DIR, 'mfe');

for (const requerido of [path.join(shellDir, 'index.html'), path.join(shellDir, 'federation.manifest.json'), mfeDir]) {
  if (!fs.existsSync(requerido)) {
    console.error(`Error: falta ${path.relative(ROOT, requerido)}. Ejecuta "npm run build:all && npm run deploy:inicial".`);
    process.exit(1);
  }
}

fs.rmSync(SALIDA, { recursive: true, force: true });
fs.mkdirSync(SALIDA, { recursive: true });
fs.cpSync(shellDir, SALIDA, {
  recursive: true,
  filter: (origen) => path.basename(origen) !== 'federation.manifest.example.json',
});
fs.cpSync(mfeDir, path.join(SALIDA, 'mfe'), { recursive: true });

console.log(`✓ Sitio para Netlify ensamblado en ${path.relative(ROOT, SALIDA)}/`);
