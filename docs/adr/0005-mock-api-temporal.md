# ADR-0005: Librería `@nutriruta/mock-api` temporal para demostración

- **Estado:** Aceptada (Temporal — solo demo)
- **Fecha:** 2026-12-08
- **Decisores:** Equipo de Plataforma NutriRuta

## Contexto

El prototipo debe clonarse, instalarse y ejecutarse localmente sin depender de un servidor backend externo ni de bases de datos, manteniendo una experiencia realista donde lo que registra el paciente se refleja en la ficha del nutricionista.

## Decisión

Crear la librería temporal **`@nutriruta/mock-api`** que expone un `HttpInterceptorFn` (`mockApiInterceptor`) respaldado por una base de datos en memoria con datos semilla (Dra. Camila, Jorge R. y 5 pacientes más, 3 plantillas de plan, 8 semanas de evolución y 3 semanas de registros), latencia configurable (300–500 ms), error forzable y soporte para `nr:conexion-cambiada`.

- El **shell** registra `mockApiInterceptor` en `app.config.ts`.
- Cada **remoto** lo registra únicamente en su `app.config.ts` de desarrollo aislado.
- Los módulos expuestos de los remotos solo usan `HttpClient` contra `/api/...` y **no importan `@nutriruta/mock-api`**.

## Consecuencias

- **Positivas:** En producción, reemplazar el backend simulado por la API real consiste únicamente en quitar `mockApiInterceptor` del `app.config.ts` del shell y apuntar el proxy/gateway `/api/...` al backend real, sin modificar ni recompilar los microfrontends.
- **Compromisos:** Los datos en memoria se reinician al recargar la página (salvo los registros pendientes guardados en IndexedDB por `mfe-paciente`).
