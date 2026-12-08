# NutriRuta — Prototipo Funcional de Microfrontends

Prototipo funcional de **NutriRuta** con arquitectura de **microfrontends por dominio** usando **Angular 22**, **Native Federation v4**, **NgRx SignalStore + Events (`provideDispatcher()`)**, **PWA (Service Worker)**, **accesibilidad WCAG 2.2 AA** y **despliegue/rollback independiente simulado**.

## Arquitectura general

```mermaid
flowchart TB
  subgraph Browser["Navegador (Composición en tiempo de ejecución)"]
    Manifest["federation.manifest.json\n(resolución dinámica)"]
    Shell["shell (puerto 4200)\nSesión · SESION_PORT · CARGADOR_REMOTO · Layout · Fallback · PWA"]
    Bus["Bus de integración (window CustomEvent v1)\nnr:sesion-cerrada · nr:valoracion-confirmada\nnr:registro-sincronizado · nr:conexion-cambiada"]

    Clinica["mfe-clinica (4201)\n./routes (RUTAS.profesional)\nClinicaStore + provideDispatcher()"]
    Paciente["mfe-paciente (4202)\n./routes (RUTAS.paciente)\nPacienteStore + provideDispatcher() + IndexedDB"]
    Evolucion["mfe-evolucion (4203)\n./ResumenIndicadores y ./GraficaEvolucion\nEvolucionStore + provideDispatcher()"]

    Manifest --> Shell
    Shell -->|"cargarRemoto()"| Clinica
    Shell -->|"cargarRemoto()"| Paciente
    Clinica -->|"CARGADOR_REMOTO"| Evolucion
    Paciente -->|"CARGADOR_REMOTO"| Evolucion
    Shell <--> Bus
    Clinica <--> Bus
    Paciente <--> Bus
    Evolucion <--> Bus
  end

  subgraph Shared["Librerías compartidas (singleton estricto)"]
    Contracts["@nutriruta/contracts\nRUTAS · SESION_PORT · CARGADOR_REMOTO · Eventos · DTO"]
    UI["@nutriruta/ui\nTokens --nr-* · nr-boton · nr-tarjeta-indicador · nr-aviso · nr-barra-navegacion"]
    MockApi["@nutriruta/mock-api (solo demo)\nHttpInterceptorFn en /api/... (fuente única de cálculo)"]
  end

  Shell --> Contracts
  Shell --> UI
  Shell --> MockApi
  Clinica --> Contracts
  Clinica --> UI
  Paciente --> Contracts
  Paciente --> UI
  Evolucion --> Contracts
  Evolucion --> UI
```

## Dominios, puertos y equipos

| Aplicación | Dominio | Puerto dev | Expone | Equipo dueño (`CODEOWNERS`) |
|---|---|---|---|---|
| `shell` | Plataforma: login, consentimiento, `SESION_PORT`, layout, `cargarRemoto()`, diagnóstico, PWA | 4200 | — (host) | `@equipo-plataforma` |
| `mfe-clinica` | Gestión clínica: lista priorizada, ficha, valoración en 5 secciones, planes | 4201 | `./routes` (`/profesional`) | `@equipo-experiencia-clinica` |
| `mfe-paciente` | Seguimiento diario móvil: Hoy, registro optimista, Mi plan, Progreso, cola IndexedDB | 4202 | `./routes` (`/paciente`) | `@equipo-experiencia-paciente` |
| `mfe-evolucion` | Evolución y analítica: presentación de indicadores (IMC, cambio de peso, adherencia) y series SVG accesibles | 4203 | `./ResumenIndicadores` y `./GraficaEvolucion` | `@equipo-analitica` |

## Versiones exactas utilizadas

- **Node / npm:** Node `v24.15.0` / npm `11.12.1`
- **Angular:** `22.3.2` (`@angular/core`, `@angular/common`, `@angular/router`, `@angular/forms`, `@angular/service-worker`), `@angular/cli` / `@angular/build` `22.3.0`
- **Native Federation:** `@angular-architects/native-federation` `22.3.0` (**v4**)
- **NgRx SignalStore + Events:** `@ngrx/signals` `22.0.1` (`provideDispatcher()` nativo), `@ngrx/operators` `22.0.1`
- **Pruebas y calidad:** `vitest` `5.x`, `@playwright/test` `1.52+`, `@axe-core/playwright` `4.10+`, `eslint` `10.x`, `angular-eslint` `22.8.0`

> **Nota sobre Native Federation v4 (Angular 22):** En v4, `federation.config.mjs` (ESM) usa `fromPackageJson()` y `mappingsFromWorkspace()` para compartir dependencias y librerías del monorepo como singletons estrictos. Además, el `loadRemoteModule` de nivel superior quedó marcado como `@deprecated` en favor del `loadRemoteModule` devuelto por `initFederation()`; el shell lo provee mediante el token `CARGADOR_REMOTO` de `@nutriruta/contracts` (ver [ADR-0002](docs/adr/0002-native-federation-composicion-cliente.md)).

## Instalación y ejecución

```bash
npm install
```

### 1. Modo desarrollo (4 servidores simultáneos)

```bash
npm run start:all
```

Abre `http://localhost:4200`. También puedes arrancar cualquier microfrontend de forma aislada:

```bash
npm run start:mfe-paciente   # http://localhost:4202
npm run start:mfe-clinica    # http://localhost:4201
npm run start:mfe-evolucion  # http://localhost:4203
```

### 2. Modo «desplegado» en un solo origen (puerto 8080)

```bash
npm run build:all
npm run deploy:inicial
npm run serve:deploy
```

Abre `http://localhost:8080`. El despliegue inicial publica:
- `shell` `1.0.0` → `/`
- `mfe-clinica` `1.4.0` → `/mfe/clinica/1.4.0/remoteEntry.json`
- `mfe-paciente` `2.1.0` → `/mfe/paciente/2.1.0/remoteEntry.json`
- `mfe-evolucion` `1.0.3` → `/mfe/evolucion/1.0.3/remoteEntry.json`

### Publicar y revertir una versión sin recompilar el shell

```bash
node scripts/publicar.mjs mfe-paciente 2.2.0
# Recarga el navegador: aparece la etiqueta "Nuevo · v2.2.0" en Hoy

node scripts/publicar.mjs --revertir mfe-paciente 2.1.0
# Recarga el navegador: la etiqueta desaparece sin recompilar nada
```

Las versiones desplegadas son **inmutables**: intentar publicar de nuevo una versión existente falla con error.

## Catálogo de contratos (`@nutriruta/contracts`)

1. **Rutas públicas (`RUTAS`):** `RUTAS.login`, `RUTAS.profesional`, `RUTAS.paciente`, `RUTAS.pacienteHoy`, `RUTAS.pacienteRegistrar`, `RUTAS.pacientePlan`, `RUTAS.pacienteProgreso`, `RUTAS.pacientePerfil`.
2. **Sesión (`SESION_PORT`):** señal de solo lectura provista por `shell`.
3. **Entradas de componentes federados:** `EntradasResumenIndicadores` y `EntradasGraficaEvolucion`.
4. **Eventos de integración (`window CustomEvent`, `version: 1`, solo identificadores, nunca datos clínicos):**

| Evento | Payload (`+ version: 1`) | Emisor | Consumidores |
|---|---|---|---|
| `nr:sesion-cerrada` | `{ motivo: 'usuario' \| 'expiracion' }` | `shell` | `mfe-clinica`, `mfe-paciente` (vacía IndexedDB), `mfe-evolucion` |
| `nr:valoracion-confirmada` | `{ pacienteId: number, valoracionId: string }` | `mfe-clinica` | `mfe-evolucion` (recarga indicadores y series) |
| `nr:registro-sincronizado` | `{ pacienteId: number, fecha: string }` | `mfe-paciente` | `mfe-evolucion` (recarga adherencia y progreso semanal) |
| `nr:conexion-cambiada` | `{ enLinea: boolean }` | `shell` | `mfe-paciente` (encola/sincroniza) y `mock-api` |

## Gobernanza y calidad automatizada

```bash
npm run lint                 # Fronteras MFE en verde
npm run lint:fronteras-demo  # Falla intencionalmente con docs/ejemplos/import-prohibido.ts
npm run check:versiones      # Misma versión de @angular/core y @ngrx/signals + singletons
npm test                     # Pruebas unitarias y de contrato Vitest en los 7 proyectos
npm run build:all            # Compilación independiente con budgets por remoto
npm run e2e                  # 7 escenarios Playwright + auditoría axe WCAG 2.2 AA
```

## Decisiones de arquitectura (ADR)

- [ADR-0001: Microfrontends por dominio](docs/adr/0001-microfrontends-por-dominio.md)
- [ADR-0002: Native Federation v4 y composición en cliente](docs/adr/0002-native-federation-composicion-cliente.md)
- [ADR-0003: Estado privado y eventos de integración](docs/adr/0003-estado-privado-y-eventos-integracion.md)
- [ADR-0004: Evolución como dominio horizontal con componentes federados](docs/adr/0004-evolucion-componente-federado.md)
- [ADR-0005: `@nutriruta/mock-api` temporal](docs/adr/0005-mock-api-temporal.md)
