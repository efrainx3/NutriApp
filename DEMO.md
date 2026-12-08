# Guion de demostración en video — NutriRuta Microfrontends (6–8 minutos)

## Preparación previa

Antes de iniciar la grabación:

```bash
npm run build:all
npm run deploy:inicial
npm run serve:deploy
```

Abre Chrome en `http://localhost:8080` con DevTools disponible (pestaña **Network** lista).

---

## Bloque 1 · Arranque desplegado y panel de diagnóstico (0:00 – 1:00)

1. Muestra la terminal corriendo `npm run serve:deploy` en `http://localhost:8080` (un solo origen: `/` para el shell y `/mfe/...` para los remotos).
2. En el navegador, haz clic en **«Diagnóstico MFE»** en la barra superior.
3. Señala la tabla generada en tiempo de ejecución a partir de `federation.manifest.json`:
   - `mfe-clinica` → `1.4.0` (`/mfe/clinica/1.4.0/remoteEntry.json`)
   - `mfe-paciente` → `2.1.0` (`/mfe/paciente/2.1.0/remoteEntry.json`)
   - `mfe-evolucion` → `1.0.3` (`/mfe/evolucion/1.0.3/remoteEntry.json`)
4. Explica brevemente que el shell descubre los remotos sin conocer sus versiones en tiempo de compilación.

---

## Bloque 2 · Login de Dra. Camila y singleton de Angular en Red (1:00 – 2:15)

1. Abre **DevTools → Network** (filtra por JS).
2. Marca la casilla obligatoria de consentimiento y pulsa **«Entrar como nutricionista (Dra. Camila)»**.
3. Muestra que se carga `mfe-clinica` bajo demanda y que **Jorge R.** aparece primero en la lista con la insignia **«Requiere atención»** (adherencia 58 %, caída desde 74 %).
4. En la ficha de Jorge (pestaña **Resumen**), señala las cuatro tarjetas de indicadores y la gráfica federada de **`mfe-evolucion`** («Bajó 3,2 kg en 8 semanas»).
5. En la pestaña **Network**, filtra por `@angular` o `angular_core` y confirma que **Angular y NgRx se descargan una sola vez** como singletons compartidos entre shell, clínica y evolución.

---

## Bloque 3 · Valoración clínica y evento `nr:valoracion-confirmada` (2:15 – 3:15)

1. Cambia a la pestaña **Valoración** de Jorge.
2. Modifica el campo **Peso (kg)** de `84.2` a `82.4` y muestra el cálculo inmediato del IMC.
3. Pulsa **«Guardar valoración»** (guardado pesimista).
4. Vuelve a la pestaña **Resumen**: sin recargar la página, la gráfica federada de `mfe-evolucion` ya refleja **«Bajó 5,0 kg en 8 semanas»** gracias al evento de integración `nr:valoracion-confirmada` `{ pacienteId: 1, valoracionId }` (sin datos clínicos en el bus).

---

## Bloque 4 · Cerrar sesión, experiencia móvil de Jorge y modo sin conexión (3:15 – 4:45)

1. Pulsa **«Cerrar sesión»** (publica `nr:sesion-cerrada` y limpia los stores de todos los dominios).
2. Activa vista móvil (375 px) en DevTools, marca consentimiento y pulsa **«Entrar como paciente (Jorge R.)»**.
3. En **Hoy**, muestra el mensaje positivo **«Cumpliste 5 de 7 días»**, las tarjetas del plan y el botón **«Registrar hoy»** (56 px).
4. Pulsa **«Registrar hoy»** → **«¿Seguiste el almuerzo?»** → **«Sí, completo»** → confirmación inmediata con `aria-live`.
5. Activa el interruptor **«Simular sin conexión»** en la barra superior del shell (publica `nr:conexion-cambiada`).
6. Registra la **Merienda** como **«Parcialmente»**: se guarda en la cola IndexedDB («En cola sin conexión»).
7. Desactiva **«Simular sin conexión»**: la cola se sincroniza automáticamente y publica `nr:registro-sincronizado`.

---

## Bloque 5 · Aislamiento de fallos con `mfe-evolucion` caído (4:45 – 5:35)

1. En la terminal, renombra temporalmente la carpeta desplegada de evolución:
   ```powershell
   Rename-Item deploy\mfe\evolucion\1.0.3 deploy\mfe\evolucion\1.0.3.off
   ```
2. Recarga `http://localhost:8080`, entra como **Dra. Camila** y abre la ficha de Jorge.
3. Muestra que en el lugar de la gráfica aparece el aviso accesible:
   *«Esta sección no está disponible en este momento. El resto de NutriRuta sigue funcionando.»* con botón **«Reintentar»**.
4. Navega por las pestañas **Plan** y **Registros** para demostrar que el resto de NutriRuta sigue operando sin errores.
5. Restaura la carpeta y pulsa **«Reintentar»** para ver la recuperación:
   ```powershell
   Rename-Item deploy\mfe\evolucion\1.0.3.off deploy\mfe\evolucion\1.0.3
   ```

---

## Bloque 6 · Despliegue independiente y rollback de `mfe-paciente` (5:35 – 6:35)

1. Publica una nueva versión inmutable de `mfe-paciente` sin recompilar el shell:
   ```bash
   node scripts/publicar.mjs mfe-paciente 2.2.0
   ```
2. Recarga el navegador, abre **Diagnóstico MFE** (ahora muestra `mfe-paciente 2.2.0`), entra como **Jorge R.** y señala la insignia visible **«Nuevo · v2.2.0»** en el progreso semanal.
3. Ejecuta el rollback inmediato sin recompilar:
   ```bash
   node scripts/publicar.mjs --revertir mfe-paciente 2.1.0
   ```
4. Recarga y entra de nuevo como **Jorge R.**: la insignia desaparece al instante.

---

## Bloque 7 · Gobernanza automatizada: ESLint y pruebas (6:35 – 7:30)

1. Agrega un import prohibido temporal en `projects/mfe-clinica/src/app/clinica.routes.ts` (por ejemplo `import '../../../mfe-paciente/src/app/version';`) y ejecuta:
   ```bash
   npm run lint
   ```
   Muestra el error explícito de `no-restricted-imports` bloqueando el acoplamiento entre microfrontends.
2. Revierte ese import temporal y ejecuta:
   ```bash
   npm run lint
   npm run check:versiones
   npm test
   npm run e2e
   ```
   Cierra el video mostrando todas las verificaciones en verde.
