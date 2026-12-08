# ADR-0004: Evolución clínica como componente federado reutilizable

- **Estado:** Aceptada
- **Fecha:** 2026-12-08
- **Decisores:** Equipos de Analítica, Experiencia Clínica y Experiencia del Paciente

## Contexto

Tanto la ficha del nutricionista (`mfe-clinica`) como la vista Progreso del paciente (`mfe-paciente`) necesitan mostrar las gráficas accesibles de peso, IMC y adherencia semanal. Duplicar el código rompería la consistencia visual y clínica; importarlo como librería estática acoplaría el despliegue de analítica al de ambos consumidores.

## Decisión

Exponer **`GraficaEvolucion`** como componente standalone federado (`./GraficaEvolucion`) desde `mfe-evolucion` con una interfaz mínima:

- `pacienteId = input.required<number>()`
- `rol = input<'Nutricionista' | 'Paciente'>('Nutricionista')`

El componente provee su propio `provideDispatcher()` y `EvolucionStore`, consulta `/api/pacientes/:id/evolucion`, adapta el lenguaje del resumen según el rol (tercera persona para profesional, segunda persona para paciente) y escucha `nr:valoracion-confirmada` y `nr:registro-sincronizado` filtrando por su `pacienteId`.

## Consecuencias

- **Positivas:** El equipo de Analítica puede mejorar visualizaciones y accesibilidad de forma independiente; un fallo de `mfe-evolucion` queda contenido en la tarjeta de evolución sin romper el resto de la ficha o la app del paciente.
- **Compromisos:** Los consumidores deben envolver su carga dinámica con un fallback accesible y botón «Reintentar».
