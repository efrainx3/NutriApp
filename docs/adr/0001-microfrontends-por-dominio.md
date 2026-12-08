# ADR-0001: Partición en microfrontends por dominio de negocio

- **Estado:** Aceptada
- **Fecha:** 2026-12-08
- **Decisores:** Equipo de Plataforma NutriRuta

## Contexto

NutriRuta atiende dos perfiles con ritmos de cambio y contextos de uso distintos: el **Nutricionista** (escritorio, gestión clínica, valoraciones y planes) y el **Paciente** (móvil, PWA, seguimiento diario y uso sin conexión), además de capacidades de **Analítica y Evolución** compartidas entre ambos. Mantener toda la aplicación en un único artefacto acoplaba los ciclos de despliegue entre equipos.

## Decisión

Dividir NutriRuta en un **shell** de plataforma y **tres microfrontends por dominio**, dentro de un monorepo del CLI de Angular con compilaciones y despliegues independientes:

| Aplicación | Dominio | Puerto dev | Expone | Equipo dueño |
|---|---|---|---|---|
| `shell` | Plataforma: sesión, consentimiento, layout, router, bus, PWA | 4200 | Host | Plataforma |
| `mfe-clinica` | Gestión clínica: pacientes, ficha, valoración, planes | 4201 | `./routes` | Experiencia clínica |
| `mfe-paciente` | Seguimiento diario: Hoy, registro, mi plan, cola offline | 4202 | `./routes` | Experiencia del paciente |
| `mfe-evolucion` | Analítica: gráficas SVG de peso, IMC y adherencia | 4203 | `./GraficaEvolucion` | Analítica |

Las fronteras se garantizan automáticamente mediante `no-restricted-imports` en `eslint.config.mjs` y se documentan en `.github/CODEOWNERS`.

## Consecuencias

- **Positivas:** Despliegues y reversiones independientes por dominio; cada equipo puede desarrollar y probar su remoto de forma aislada (`ng serve mfe-paciente`).
- **Compromisos:** Requiere disciplina en contratos compartidos (`@nutriruta/contracts`), alineación de versiones de Angular/NgRx (`npm run check:versiones`) y pruebas E2E integradas.
