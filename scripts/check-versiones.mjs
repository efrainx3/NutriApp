#!/usr/bin/env node
/**
 * Verifica gobernanza de versiones y configuración compartida en el monorepo:
 * 1. Todas las aplicaciones usan la misma versión de @angular/core y @ngrx/signals.
 * 2. Cada federation.config.mjs declara singleton + strictVersion y comparte @nutriruta/contracts y @nutriruta/ui.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const rootPkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const angularVersion = rootPkg.dependencies?.['@angular/core'];
const ngrxVersion = rootPkg.dependencies?.['@ngrx/signals'];

let errores = 0;

if (!angularVersion || !ngrxVersion) {
  console.error('✗ Faltan @angular/core o @ngrx/signals en package.json raíz.');
  errores++;
} else {
  console.log(`✓ Versiones raíz: @angular/core=${angularVersion}, @ngrx/signals=${ngrxVersion}`);
}

const apps = ['shell', 'mfe-clinica', 'mfe-paciente', 'mfe-evolucion'];

for (const app of apps) {
  const pkgPath = path.join(ROOT, 'projects', app, 'package.json');
  if (fs.existsSync(pkgPath)) {
    const appPkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
    const appNg = appPkg.dependencies?.['@angular/core'];
    const appNgrx = appPkg.dependencies?.['@ngrx/signals'];
    if (appNg && appNg !== angularVersion) {
      console.error(`✗ ${app} declara @angular/core=${appNg} (esperado ${angularVersion}).`);
      errores++;
    }
    if (appNgrx && appNgrx !== ngrxVersion) {
      console.error(`✗ ${app} declara @ngrx/signals=${appNgrx} (esperado ${ngrxVersion}).`);
      errores++;
    }
  }

  const fedPath = path.join(ROOT, 'projects', app, 'federation.config.mjs');
  if (!fs.existsSync(fedPath)) {
    console.error(`✗ Falta ${fedPath}`);
    errores++;
    continue;
  }

  const contenido = fs.readFileSync(fedPath, 'utf8');
  const checks = [
    ['singleton: true', 'singleton'],
    ['strictVersion: true', 'strictVersion'],
    ["'@angular/*'", '@angular/*'],
    ["'@ngrx/signals'", '@ngrx/signals'],
    ["'@nutriruta/contracts'", '@nutriruta/contracts'],
    ["'@nutriruta/ui'", '@nutriruta/ui'],
  ];

  for (const [token, etiqueta] of checks) {
    if (!contenido.includes(token)) {
      console.error(`✗ ${app}/federation.config.mjs no configura ${etiqueta}`);
      errores++;
    }
  }
}

if (errores > 0) {
  console.error(`\nFalló la verificación de versiones con ${errores} error(es).`);
  process.exit(1);
}

console.log('✓ Todas las aplicaciones comparten la misma versión de Angular y NgRx como singleton estricto.');
