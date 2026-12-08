# ADR-0003: Estado privado por microfrontend y bus de eventos de integración

- **Estado:** Aceptada
- **Fecha:** 2026-12-08
- **Decisores:** Equipo de Plataforma NutriRuta

## Contexto

Los microfrontends se cargan dentro del mismo árbol de inyectores del shell. Si los stores de dominio o el `Dispatcher` de `@ngrx/signals/events` se registraran en `root`, el estado y los eventos internos de un dominio podrían fugarse o colisionar con otro.

## Decisión

1. **Alcance local de stores y eventos:** Ningún store de dominio usa `providedIn: 'root'`. Cada remoto provee su store y llama a **`provideDispatcher()`** (API nativa verificada en `@ngrx/signals/events` 22.0.1) en sus rutas raíz (`clinica.routes.ts`, `paciente.routes.ts`) o en el componente expuesto (`GraficaEvolucion`).
2. **Sesión propiedad del shell:** `SesionStore` vive únicamente en `shell` y se expone a los remotos mediante el token `SESION_PORT` de `@nutriruta/contracts` como una `Signal<EstadoSesion | null>` de solo lectura.
3. **Eventos de integración por contrato:** La comunicación entre dominios ocurre solo por URL, inputs del componente federado y `CustomEvent` en `window` mediante `publicar()` y `escuchar()` (con campo `version: 1` y limpieza con `DestroyRef`):
   - `nr:sesion-cerrada` `{ motivo }` → reinicia todos los stores y vacía la cola IndexedDB.
   - `nr:valoracion-confirmada` `{ pacienteId, valoracionId }` → `mfe-evolucion` recarga la serie.
   - `nr:registro-sincronizado` `{ pacienteId, fecha }` → `mfe-evolucion` recarga la adherencia.
   - `nr:conexion-cambiada` `{ enLinea }` → `mfe-paciente` encola o sincroniza.
4. **Privacidad en el bus:** Los eventos transportan únicamente identificadores y metadatos técnicos; nunca datos clínicos.

## Consecuencias

- **Positivas:** Aislamiento total de estado, cero acoplamiento directo entre remotos y limpieza garantizada al cerrar sesión.
- **Compromisos:** Los cambios de contrato de eventos requieren versionado explícito y pruebas de contrato/consumidor.
