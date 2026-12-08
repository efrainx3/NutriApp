import { execSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, Page, test } from '@playwright/test';

async function entrarComo(page: Page, rol: 'Nutricionista' | 'Paciente'): Promise<void> {
  await page.goto('/login');
  await page.getByLabel(/Acepto el consentimiento informado/i).check();
  if (rol === 'Nutricionista') {
    await page.getByRole('button', { name: /Entrar como nutricionista/i }).click();
    await expect(page).toHaveURL(/\/profesional/);
  } else {
    await page.getByRole('button', { name: /Entrar como paciente/i }).click();
    await expect(page).toHaveURL(/\/paciente/);
  }
}

async function verificarAccesibilidadSinGraves(page: Page, etiqueta: string): Promise<void> {
  const resultado = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  const graves = resultado.violations.filter(
    (v) => v.impact === 'serious' || v.impact === 'critical'
  );
  expect(graves, `Violaciones axe serias/críticas en ${etiqueta}`).toEqual([]);
}

test.describe('NutriRuta Microfrontends — Flujos E2E, Accesibilidad y Gobernanza', () => {
  test('1. Ingreso por rol carga solo el MFE del perfil y descarga Angular una sola vez', async ({
    page,
  }) => {
    const scriptsDescargados: string[] = [];
    page.on('response', (res) => {
      if (res.status() === 200 && res.url().endsWith('.js')) {
        scriptsDescargados.push(res.url());
      }
    });

    await page.setViewportSize({ width: 1280, height: 800 });
    await entrarComo(page, 'Nutricionista');
    await expect(page.getByText(/Bajó 3,2 kg en 8 semanas/i).first()).toBeVisible();

    expect(scriptsDescargados.some((u) => u.includes('/mfe/clinica/'))).toBe(true);
    expect(scriptsDescargados.some((u) => u.includes('/mfe/evolucion/'))).toBe(true);
    expect(scriptsDescargados.some((u) => u.includes('/mfe/paciente/'))).toBe(false);

    // Verificar que @angular/core (y sus entrypoints) se descarga una sola vez desde el shell y nunca desde /mfe/
    const angularCoreChunks = scriptsDescargados.filter((u) => /angular_core/i.test(u));
    const angularCoreDesdeRemotos = angularCoreChunks.filter((u) => u.includes('/mfe/'));
    expect(angularCoreChunks.length).toBeGreaterThan(0);
    expect(angularCoreDesdeRemotos).toEqual([]);
    expect(new Set(angularCoreChunks).size).toBe(angularCoreChunks.length);

    // Ahora con Jorge en una navegación limpia: se carga mfe-paciente y NO mfe-clinica
    const scriptsPaciente: string[] = [];
    const listenerPac = (res: { status: () => number; url: () => string }) => {
      if (res.status() === 200 && res.url().endsWith('.js')) {
        scriptsPaciente.push(res.url());
      }
    };
    page.on('response', listenerPac);
    await page.setViewportSize({ width: 375, height: 812 });
    await entrarComo(page, 'Paciente');
    await expect(page.getByText(/Cumpliste 5 de 7 días/i)).toBeVisible();
    page.off('response', listenerPac);

    expect(scriptsPaciente.some((u) => /\/mfe\/paciente\/[^/]+\/routes/i.test(u))).toBe(true);
    expect(scriptsPaciente.some((u) => /\/mfe\/clinica\/[^/]+\/routes/i.test(u))).toBe(false);
  });

  test('2. Registro del almuerzo de Jorge con confirmación inmediata, cola offline y sincronización', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await entrarComo(page, 'Paciente');

    await expect(page.getByText(/Cumpliste 5 de 7 días/i)).toBeVisible();
    await verificarAccesibilidadSinGraves(page, 'Hoy Paciente');

    // Registro del almuerzo en línea
    await page.getByRole('button', { name: /Registrar hoy/i }).click();
    await expect(page.getByRole('heading', { name: /¿Seguiste el almuerzo\?/i })).toBeVisible();
    await verificarAccesibilidadSinGraves(page, 'Registro de comida');

    await page.getByRole('button', { name: /Sí, completo/i }).click();
    await expect(page.getByText(/Almuerzo registrado y sincronizado/i)).toBeVisible();

    // Registro de cena sin conexión -> en cola -> sincronización al reconectar
    await page.getByLabel('Simular sin conexión').check();
    await expect(page.getByText(/Modo sin conexión simulado activo/i)).toBeVisible();

    await page.locator('#comida-select').selectOption('cena');
    await page.getByRole('button', { name: /Parcialmente/i }).click();
    await expect(page.getByText(/cola sin conexión/i)).toBeVisible();

    await page.getByRole('button', { name: /Volver a Hoy/i }).click();
    await expect(page.getByText(/Tienes 1 registro\(s\) en cola local/i)).toBeVisible();

    await page.getByLabel('Simular sin conexión').uncheck();
    await expect(page.getByText(/Se sincronizaron 1 registro\(s\) pendientes/i)).toBeVisible();
  });

  test('3. Ficha de Jorge: indicadores y gráfica federados se actualizan tras nr:valoracion-confirmada', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await entrarComo(page, 'Nutricionista');

    const primerPaciente = page.locator('.pacientes-ul li').first();
    await expect(primerPaciente).toContainText('Jorge R.');
    await expect(primerPaciente).toContainText('Requiere atención');

    // ResumenIndicadores + GraficaEvolucion federados visibles; Valoración oculta
    await expect(page.getByRole('article', { name: 'IMC actual: 28,5' })).toBeVisible();
    await expect(page.getByText(/Bajó 3,2 kg en 8 semanas/i).first()).toBeVisible();
    await expect(page.locator('#val-peso')).toBeHidden();
    await verificarAccesibilidadSinGraves(page, 'Lista y Ficha Resumen');

    // Nueva valoración actualiza indicadores (IMC 27,9) y gráfica (Bajó 5,0 kg)
    await page.getByRole('tab', { name: 'Valoración' }).click();
    await verificarAccesibilidadSinGraves(page, 'Valoración');

    await page.locator('#val-peso').fill('82.4');
    await page.getByRole('button', { name: /Guardar valoración/i }).click();
    await expect(page.getByText(/Valoración guardada/i)).toBeVisible();

    await page.getByRole('tab', { name: 'Resumen' }).click();
    await expect(page.getByRole('article', { name: 'IMC actual: 27,9' })).toBeVisible();
    await expect(page.getByText(/Bajó 5,0 kg en 8 semanas/i).first()).toBeVisible();
  });

  test('4. Con mfe-evolucion inaccesible: la ficha muestra aviso y el resto funciona', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.route('**/mfe/evolucion/**', (route) => route.abort());

    await entrarComo(page, 'Nutricionista');
    await expect(
      page.getByText(/Esta sección no está disponible en este momento/i).first()
    ).toBeVisible();
    await expect(page.getByRole('button', { name: 'Reintentar' }).first()).toBeVisible();

    // El resto de la ficha sigue funcionando
    await page.getByRole('tab', { name: 'Plan' }).click();
    await expect(page.getByText(/Plan asignado actualmente/i)).toBeVisible();
  });

  test('5. Publicar mfe-paciente 2.2.0 muestra el cambio sin recompilar el shell y revertir a 2.1.0 lo quita', async ({
    page,
  }) => {
    const dir220 = path.resolve(process.cwd(), 'deploy', 'mfe', 'paciente', '2.2.0');
    if (fs.existsSync(dir220)) {
      fs.rmSync(dir220, { recursive: true, force: true });
    }

    try {
      execSync('node scripts/publicar.mjs mfe-paciente 2.2.0', { stdio: 'pipe' });

      await page.setViewportSize({ width: 375, height: 812 });
      await entrarComo(page, 'Paciente');
      await expect(page.getByTestId('badge-nuevo-v22')).toBeVisible();

      execSync('node scripts/publicar.mjs --revertir mfe-paciente 2.1.0', { stdio: 'pipe' });

      await page.reload();
      await entrarComo(page, 'Paciente');
      await expect(page.getByTestId('badge-nuevo-v22')).toHaveCount(0);
    } finally {
      execSync('node scripts/publicar.mjs --revertir mfe-paciente 2.1.0', { stdio: 'pipe' });
      if (fs.existsSync(dir220)) {
        fs.rmSync(dir220, { recursive: true, force: true });
      }
    }
  });

  test('6. Cerrar sesión limpia la pantalla y vacía la cola sin conexión en IndexedDB', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await entrarComo(page, 'Paciente');

    // Encolar un registro offline antes de cerrar sesión
    await page.getByLabel('Simular sin conexión').check();
    await page.getByRole('button', { name: /Registrar hoy/i }).click();
    await page.getByRole('button', { name: /Parcialmente/i }).click();
    await expect(page.getByText(/cola sin conexión/i)).toBeVisible();

    // Cerrar sesión debe limpiar UI y vaciar IndexedDB
    await page.getByRole('button', { name: 'Cerrar sesión' }).click();
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByText('Control Glucémico')).toHaveCount(0);

    const pendientesEnDb = await page.evaluate(async () => {
      return new Promise<number>((resolve) => {
        const req = indexedDB.open('nutriruta-paciente-offline', 1);
        req.onsuccess = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains('registros_pendientes')) {
            db.close();
            resolve(0);
            return;
          }
          const tx = db.transaction('registros_pendientes', 'readonly');
          const countReq = tx.objectStore('registros_pendientes').count();
          countReq.onsuccess = () => {
            db.close();
            resolve(countReq.result);
          };
          countReq.onerror = () => {
            db.close();
            resolve(-1);
          };
        };
        req.onerror = () => resolve(0);
      });
    });

    expect(pendientesEnDb).toBe(0);
  });

  test('7. Gobernanza: npm run lint pasa y npm run lint:fronteras-demo falla con la regla de fronteras', () => {
    const lintOk = spawnSync('npm', ['run', 'lint'], {
      shell: true,
      encoding: 'utf8',
    });
    expect(lintOk.status, lintOk.stdout + lintOk.stderr).toBe(0);

    const lintDemo = spawnSync('npm', ['run', 'lint:fronteras-demo'], {
      shell: true,
      encoding: 'utf8',
    });
    expect(lintDemo.status).not.toBe(0);
    expect(`${lintDemo.stdout}\n${lintDemo.stderr}`).toContain('Regla de frontera MFE');
  });
});
