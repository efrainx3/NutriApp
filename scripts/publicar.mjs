#!/usr/bin/env node
/**
 * Script de publicación y reversión inmutable de microfrontends de NutriRuta.
 *
 * Uso:
 *   node scripts/publicar.mjs <app> <version>
 *   node scripts/publicar.mjs --revertir <app> <version>
 *   node scripts/publicar.mjs --inicial
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT, 'dist');
const DEPLOY_DIR = path.join(ROOT, 'deploy');
const SHELL_DEPLOY_DIR = path.join(DEPLOY_DIR, 'shell');
const MANIFEST_PATH = path.join(SHELL_DEPLOY_DIR, 'federation.manifest.json');

const DOMINIOS = {
  'mfe-clinica': 'clinica',
  'mfe-paciente': 'paciente',
  'mfe-evolucion': 'evolucion',
};

function leerManifiesto() {
  if (!fs.existsSync(MANIFEST_PATH)) {
    return {};
  }
  return JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
}

function guardarManifiesto(manifiesto) {
  fs.mkdirSync(SHELL_DEPLOY_DIR, { recursive: true });
  fs.writeFileSync(MANIFEST_PATH, `${JSON.stringify(manifiesto, null, 2)}\n`, 'utf8');
}

function copiarDirectorio(origen, destino) {
  fs.mkdirSync(destino, { recursive: true });
  fs.cpSync(origen, destino, { recursive: true });
}

function publicarShell(version) {
  const origen = path.join(DIST_DIR, 'shell', 'browser');
  if (!fs.existsSync(origen)) {
    console.error(`Error: no existe el build de shell en ${origen}. Ejecuta "npm run build:shell".`);
    process.exit(1);
  }
  const manifiestoPrevio = leerManifiesto();
  copiarDirectorio(origen, SHELL_DEPLOY_DIR);
  if (Object.keys(manifiestoPrevio).length > 0) {
    guardarManifiesto(manifiestoPrevio);
  }
  console.log(`✓ shell ${version} publicado en deploy/shell/`);
}

function publicarRemoto(app, version) {
  const dominio = DOMINIOS[app];
  if (!dominio) {
    console.error(
      `Error: aplicación desconocida "${app}". Valores válidos: shell, mfe-clinica, mfe-paciente, mfe-evolucion.`
    );
    process.exit(1);
  }

  const origen = path.join(DIST_DIR, app, 'browser');
  if (!fs.existsSync(origen)) {
    console.error(`Error: no existe el build de ${app} en ${origen}. Ejecuta "npm run build:${app}".`);
    process.exit(1);
  }

  const destino = path.join(DEPLOY_DIR, 'mfe', dominio, version);
  if (fs.existsSync(destino)) {
    console.error(
      `Error de inmutabilidad: la versión ${version} de ${app} ya existe en ${path.relative(ROOT, destino)}. Las versiones desplegadas son inmutables; usa una nueva versión o --revertir.`
    );
    process.exit(1);
  }

  copiarDirectorio(origen, destino);
  const manifiesto = leerManifiesto();
  manifiesto[app] = `/mfe/${dominio}/${version}/remoteEntry.json`;
  guardarManifiesto(manifiesto);

  console.log(`✓ ${app} ${version} publicado en deploy/mfe/${dominio}/${version}/`);
  console.log(`✓ Manifiesto actualizado: ${app} -> ${manifiesto[app]}`);
}

function revertirRemoto(app, version) {
  const dominio = DOMINIOS[app];
  if (!dominio) {
    console.error(`Error: remoto desconocido "${app}".`);
    process.exit(1);
  }

  const remoteEntry = path.join(DEPLOY_DIR, 'mfe', dominio, version, 'remoteEntry.json');
  if (!fs.existsSync(remoteEntry)) {
    console.error(
      `Error: no se encontró la versión ${version} de ${app} en deploy/mfe/${dominio}/${version}/.`
    );
    process.exit(1);
  }

  const manifiesto = leerManifiesto();
  manifiesto[app] = `/mfe/${dominio}/${version}/remoteEntry.json`;
  guardarManifiesto(manifiesto);

  console.log(`↺ ${app} revertido a ${version} sin recompilar.`);
  console.log(`✓ Manifiesto actualizado: ${app} -> ${manifiesto[app]}`);
}

function deployInicial() {
  // Limpia artefactos desplegados previos preservando el manifiesto de ejemplo
  const mfeDir = path.join(DEPLOY_DIR, 'mfe');
  if (fs.existsSync(mfeDir)) {
    fs.rmSync(mfeDir, { recursive: true, force: true });
  }
  if (fs.existsSync(SHELL_DEPLOY_DIR)) {
    for (const entry of fs.readdirSync(SHELL_DEPLOY_DIR)) {
      if (entry === 'federation.manifest.example.json') continue;
      fs.rmSync(path.join(SHELL_DEPLOY_DIR, entry), { recursive: true, force: true });
    }
  }

  publicarShell('1.0.0');
  publicarRemoto('mfe-clinica', '1.4.0');
  publicarRemoto('mfe-paciente', '2.1.0');
  publicarRemoto('mfe-evolucion', '1.0.3');
  console.log('\nDespliegue inicial completado en deploy/.');
}

const args = process.argv.slice(2);

if (args[0] === '--inicial') {
  deployInicial();
} else if (args[0] === '--revertir') {
  const [, app, version] = args;
  if (!app || !version) {
    console.error('Uso: node scripts/publicar.mjs --revertir <app> <version>');
    process.exit(1);
  }
  revertirRemoto(app, version);
} else {
  const [app, version] = args;
  if (!app || !version) {
    console.error('Uso: node scripts/publicar.mjs <app> <version>');
    process.exit(1);
  }
  if (app === 'shell') {
    publicarShell(version);
  } else {
    publicarRemoto(app, version);
  }
}
