# Guion de demostración en video — NutriRuta Microfrontends (6–8 minutos)

## Preparación previa

```bash
npm run build:all
npm run deploy:inicial
npm run serve:deploy
```

Abre Chrome en `http://localhost:8080` con DevTools disponible (pestaña **Network** lista).

---

## Bloque 1 · Ingreso por rol y singleton de Angular (0:00 – 1:15)

1. Muestra la terminal ejecutando `npm run serve:deploy` en `http://localhost:8080` (un solo origen: `/` para el shell y `/mfe/...` para los remotos).
2. En el navegador, haz clic en **«Diagnóstico MFE»** para mostrar las versiones descubiertas en tiempo de ejecución desde `federation.manifest.json`:
   - `mfe-clinica` `1.4.0`
   - `mfe-paciente` `2.1.0`
   - `mfe-evolucion` `1.0.3`
3. Abre **DevTools → Network** (filtro JS). Marca consentimiento y entra como **Dra. Camila**:
   - Se carga `mfe-clinica` (y `mfe-evolucion` para la ficha), pero **no** `mfe-paciente`.
   - Filtra por `angular_core` y muestra que Angular se descarga **una sola vez** desde el shell.
4. Cierra sesión, entra como **Jorge R.** (en vista móvil 375 px) y muestra que se carga `mfe-paciente` (y `ResumenIndicadores` compacto de `mfe-evolucion`), sin cargar las rutas de `mfe-clinica`.

---

## Bloque 2 · Registro de una comida y modo sin conexión (1:15 – 2:30)

1. En la vista **Hoy** de Jorge, señala el progreso semanal en lenguaje positivo (**«Cumpliste 5 de 7 días»**, servido por `ResumenIndicadores` variante `compacta` de `mfe-evolucion`) y el botón **«Registrar hoy»** (56 px).
2. Pulsa **«Registrar hoy»** → **«¿Seguiste el almuerzo?»** → **«Sí, completo»** → confirmación inmediata con `aria-live`.
3. Activa el interruptor **«Simular sin conexión»** en la barra superior del shell (publica `nr:conexion-cambiada`).
4. Selecciona **Cena**, pulsa **«Parcialmente»** y vuelve a **Hoy**: aparece el aviso de registro **en cola** (guardado en IndexedDB).
5. Desactiva **«Simular sin conexión»**: la cola se sincroniza automáticamente y publica `nr:registro-sincronizado`.

---

## Bloque 3 · Ficha clínica y actualización por evento `nr:valoracion-confirmada` (2:30 – 3:45)

1. Cierra sesión, cambia a vista escritorio (≥ 1280 px) y entra como **Dra. Camila**.
2. Señala que **Jorge R.** aparece primero en la lista con la etiqueta **«Requiere atención»** (calculada por `mock-api`, sin duplicar fórmulas en `mfe-clinica`).
3. En la pestaña **Resumen** de la ficha, señala:
   - **`ResumenIndicadores`** federado de `mfe-evolucion` (IMC `28,5`, Cambio de peso `-3,2 kg`, Adherencia `58 %`).
   - Tarjeta propia de **Próximo control**.
   - **`GraficaEvolucion`** federada de `mfe-evolucion` («Bajó 3,2 kg en 8 semanas»).
4. Cambia a la pestaña **Valoración**, actualiza el peso de `84.2` a `82.4` kg (IMC al instante `27,9`) y pulsa **«Guardar valoración»**.
5. Vuelve a **Resumen**: sin recargar la página, tanto `ResumenIndicadores` (`27,9` / `-5,0 kg`) como `GraficaEvolucion` («Bajó 5,0 kg en 8 semanas») ya se actualizaron por el evento `nr:valoracion-confirmada`.

---

## Bloque 4 · Aislamiento de fallos con `mfe-evolucion` inaccesible (3:45 – 4:40)

1. En la terminal, renombra temporalmente la carpeta desplegada de `mfe-evolucion`:
   ```powershell
   Rename-Item deploy\mfe\evolucion\1.0.3 deploy\mfe\evolucion\1.0.3.off
   ```
2. Recarga `http://localhost:8080` y entra como **Dra. Camila**.
3. En la ficha de Jorge, los bloques de `mfe-evolucion` muestran el aviso accesible *«Esta sección no está disponible en este momento. El resto de NutriRuta sigue funcionando.»* con botón **«Reintentar»**, mientras que las pestañas **Plan**, **Valoración** y **Registros** siguen funcionando sin errores.
4. Restaura la carpeta y pulsa **«Reintentar»**:
   ```powershell
   Rename-Item deploy\mfe\evolucion\1.0.3.off deploy\mfe\evolucion\1.0.3
   ```

---

## Bloque 5 · Despliegue independiente y rollback de `mfe-paciente` (4:40 – 5:45)

1. Publica la versión inmutable `2.2.0` sin recompilar el shell:
   ```bash
   node scripts/publicar.mjs mfe-paciente 2.2.0
   ```
2. Recarga `http://localhost:8080`, abre **Diagnóstico MFE** (`mfe-paciente` → `2.2.0`) y entra como **Jorge R.**: aparece la etiqueta **«Nuevo · v2.2.0»**.
3. Ejecuta el rollback inmediato sin recompilar:
   ```bash
   node scripts/publicar.mjs --revertir mfe-paciente 2.1.0
   ```
4. Recarga y entra de nuevo como **Jorge R.**: la etiqueta desaparece al instante.

---

## Bloque 6 · Cierre de sesión y limpieza de estado (5:45 – 6:20)

1. Con sesión iniciada, pulsa **«Cerrar sesión»**.
2. Explica que el shell publica `nr:sesion-cerrada` `{ motivo: 'usuario', version: 1 }`, lo que reinicia los stores privados de `mfe-clinica`, `mfe-paciente` y `mfe-evolucion` y vacía la cola offline en IndexedDB, sin dejar datos clínicos del usuario anterior en pantalla.

---

## Bloque 7 · Gobernanza automatizada (6:20 – 7:30)

1. Demuestra el rechazo automático de un import prohibido entre microfrontends usando el archivo de ejemplo `docs/ejemplos/import-prohibido.ts`:
   ```bash
   npm run lint:fronteras-demo
   ```
   Señala el error de `no-restricted-imports` con el mensaje de frontera MFE.
2. Ejecuta la batería completa en verde:
   ```bash
   npm run lint
   npm run check:versiones
   npm test
   npm run e2e
   ```
