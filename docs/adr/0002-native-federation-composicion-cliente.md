# ADR-0002: Native Federation v4 y composición en cliente

- **Estado:** Aceptada
- **Fecha:** 2026-12-08
- **Decisores:** Equipo de Plataforma NutriRuta

## Contexto

El prototipo usa Angular 22 con el builder basado en `esbuild` (`@angular/build:application`). Necesitamos composición en tiempo de ejecución en el navegador sin depender de Webpack ni recompilar el shell al publicar nuevas versiones de un remoto.

## Decisión

Adoptar **`@angular-architects/native-federation` `^22.3.0`** (arquitectura **v4** basada en estándares web: ES Modules e Import Maps con `es-module-shims`):

1. **Descubrimiento dinámico por manifiesto:** El shell ejecuta `initFederation('federation.manifest.json')` antes de `import('./bootstrap')`. En producción simulada (`deploy/`), `scripts/publicar.mjs` actualiza `deploy/shell/federation.manifest.json` con rutas inmutables `/mfe/<dominio>/<versión>/remoteEntry.json`.
2. **APIs v4 utilizadas:** En v4, `federation.config.mjs` (ESM) utiliza `withNativeFederation`, `fromPackageJson({ singleton: true, strictVersion: true, requiredVersion: 'auto' })` con `.patch(['@angular/*'], { includeSecondaries: { keepAll: true } })` y `.patch(['@ngrx/signals'], { includeSecondaries: { keepAll: true } })`, y `mappingsFromWorkspace({ singleton: true, strictVersion: true }).only(['@nutriruta/contracts', '@nutriruta/ui']).get()`.
3. **Puerto `CARGADOR_REMOTO`:** En Native Federation v4, el `loadRemoteModule` de nivel superior está marcado como `@deprecated` porque depende de una instancia por módulo. Para que los remotos (`mfe-clinica` y `mfe-paciente`) carguen `mfe-evolucion` usando el orquestador inicializado por el shell, el shell expone el `loadRemoteModule` devuelto por `initFederation()` a través del token `CARGADOR_REMOTO` definido en `@nutriruta/contracts`.
4. **Aislamiento de fallos:** Las rutas remotas pasan por `cargarRemoto()`, y `GraficaEvolucion` por envoltorios dedicados que muestran un aviso accesible y botón «Reintentar» si el remoto falla.
5. **Presupuestos (`budgets`):** Angular CLI evalúa `budgets` sobre tamaño **sin comprimir (raw)**; el arranque de `es-module-shims` + runtime de federación ocupa ~150 kB raw (~45 kB comprimidos). Se fijaron umbrales en `angular.json` de 180 kB warning / 220 kB error raw (~55–65 kB comprimidos), cumpliendo holgadamente la meta de ≤ 150 kB comprimidos.

## Consecuencias

- **Positivas:** Angular y NgRx se descargan una sola vez en la pestaña de red; cero dependencia de Webpack; despliegue y rollback en segundos.
- **Compromisos:** En el servidor estático (`servir-deploy.mjs`), la política CSP debe permitir `script-src 'self' 'unsafe-inline' blob:` para soportar `es-module-shims`.
