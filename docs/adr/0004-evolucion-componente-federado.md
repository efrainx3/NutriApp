# ADR-0004: Evolución como dominio horizontal con componentes federados

- **Estado:** Aceptada
- **Fecha:** 2026-12-08
- **Decisores:** Equipos de Analítica, Experiencia Clínica y Experiencia del Paciente

## Contexto

Tanto la ficha del nutricionista (`mfe-clinica`) como las pantallas Hoy y Progreso del paciente (`mfe-paciente`) necesitan presentar indicadores (IMC, cambio de peso, adherencia semanal, progreso semanal en lenguaje positivo) y gráficas de evolución. Calcular cifras en dos microfrontends o duplicar visualizaciones generaría discrepancias clínicas entre roles y acoplaría los despliegues.

## Decisión

Modelar **`mfe-evolucion`** como un dominio horizontal de presentación analítica que expone **dos componentes standalone federados**:

1. **`./ResumenIndicadores`** (`ResumenIndicadores`):
   - Entradas: `pacienteId: number`, `rol: 'Nutricionista' | 'Paciente'`, `variante: 'completa' | 'compacta'`.
   - `completa`: tarjetas de IMC, cambio de peso y adherencia semanal (usada en la ficha de `mfe-clinica` y en Progreso de `mfe-paciente`).
   - `compacta`: progreso semanal en lenguaje positivo sin culpa («Cumpliste 5 de 7 días», usada en Hoy de `mfe-paciente`).
2. **`./GraficaEvolucion`** (`GraficaEvolucion`):
   - Entradas: `pacienteId: number`, `rol: 'Nutricionista' | 'Paciente'`.
   - Gráficas SVG propias de peso/IMC (8 semanas) y adherencia semanal + tabla alternativa accesible.

**Fuente única de cálculo:** IMC, cambio de peso, adherencia y la marca `requiereAtencion` se calculan únicamente en `mock-api` (en producción, en la API backend). Ningún microfrontend recalcula estas cifras; solo `mfe-evolucion` presenta indicadores y series. Ambos componentes proveen su propio `provideDispatcher()` + `EvolucionStore` y recargan automáticamente al escuchar `nr:valoracion-confirmada` y `nr:registro-sincronizado`.

## Consecuencias

- **Positivas:** Nutricionista y paciente siempre ven cifras consistentes; Analítica despliega mejoras de presentación de forma independiente; un fallo de `mfe-evolucion` queda contenido con aviso accesible y botón «Reintentar».
- **Compromisos:** Los consumidores (`mfe-clinica` y `mfe-paciente`) deben envolver ambos componentes federados con carga aislada por `CARGADOR_REMOTO`.
