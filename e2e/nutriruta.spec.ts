import { execSync } from 'node:child_process';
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

test.describe('NutriRuta Microfrontends — Flujos E2E y Accesibilidad', () => {
  test('1. Login de Camila carga mfe-clinica y muestra a Jorge con "Requiere atención"', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await entrarComo(page, 'Nutricionista');

    const primerPaciente = page.locator('.pacientes-ul li').first();
    await expect(primerPaciente).toContainText('Jorge R.');
    await expect(primerPaciente).toContainText('Requiere atención');

    // Accesibilidad de lista y ficha (Resumen): solo el tab activo debe ser visible
    await expect(page.getByText(/Bajó 3,2 kg en 8 semanas/i)).toBeVisible();
    await expect(page.locator('#val-peso')).toBeHidden();
    await verificarAccesibilidadSinGraves(page, 'Lista y Ficha Resumen');
  });

  test('2. Valoración de Jorge actualiza la gráfica federada tras nr:valoracion-confirmada', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await entrarComo(page, 'Nutricionista');
    await expect(page.getByText(/Bajó 3,2 kg en 8 semanas/i)).toBeVisible();

    await page.getByRole('tab', { name: 'Valoración' }).click();
    await verificarAccesibilidadSinGraves(page, 'Valoración');

    const inputPeso = page.locator('#val-peso');
    await inputPeso.fill('82.4');
    await page.getByRole('button', { name: /Guardar valoración/i }).click();

    await expect(page.getByText(/Valoración guardada/i)).toBeVisible();

    await page.getByRole('tab', { name: 'Resumen' }).click();
    // 87.4 -> 82.4 = Bajó 5,0 kg en 8 semanas
    await expect(page.getByText(/Bajó 5,0 kg en 8 semanas/i)).toBeVisible();
  });

  test('3. Login de Jorge permite registrar el almuerzo con confirmación inmediata y pasa axe', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await entrarComo(page, 'Paciente');

    await expect(page.getByText(/Cumpliste 5 de 7 días/i)).toBeVisible();
    await verificarAccesibilidadSinGraves(page, 'Hoy Paciente');

    await page.getByRole('button', { name: /Registrar hoy/i }).click();
    await expect(page.getByRole('heading', { name: /¿Seguiste el almuerzo\?/i })).toBeVisible();
    await verificarAccesibilidadSinGraves(page, 'Registro de comida');

    await page.getByRole('button', { name: /Sí, completo/i }).click();
    await expect(page.getByText(/Almuerzo registrado y sincronizado/i)).toBeVisible();
  });

  test('4. Sin conexión: el registro queda en cola y se sincroniza al reconectar', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await entrarComo(page, 'Paciente');

    await page.getByLabel('Simular sin conexión').check();
    await expect(page.getByText(/Modo sin conexión simulado activo/i)).toBeVisible();

    await page.getByRole('button', { name: /Registrar hoy/i }).click();
    await page.getByRole('button', { name: /Parcialmente/i }).click();
    await expect(page.getByText(/cola sin conexión/i)).toBeVisible();

    await page.getByRole('button', { name: /Volver a Hoy/i }).click();
    await expect(page.getByText(/Tienes 1 registro\(s\) en cola local/i)).toBeVisible();

    await page.getByLabel('Simular sin conexión').uncheck();
    await expect(page.getByText(/Se sincronizaron 1 registro\(s\) pendientes/i)).toBeVisible();
  });

  test('5. Con mfe-evolucion inaccesible: la ficha muestra aviso y el resto funciona', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.route('**/mfe/evolucion/**', (route) => route.abort());

    await entrarComo(page, 'Nutricionista');
    await expect(page.getByText(/Esta sección no está disponible en este momento/i)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Reintentar' })).toBeVisible();

    // El resto de la ficha sigue funcionando
    await page.getByRole('tab', { name: 'Plan' }).click();
    await expect(page.getByText(/Plan asignado actualmente/i)).toBeVisible();
  });

  test('6. Publicar mfe-paciente 2.2.0 muestra el cambio sin recompilar el shell y revertir a 2.1.0 lo quita', async ({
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

  test('7. Cerrar sesión limpia el estado y no deja datos del paciente anterior en pantalla', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await entrarComo(page, 'Nutricionista');
    await expect(page.getByText('Elena Morales')).toBeVisible();

    await page.getByRole('button', { name: 'Cerrar sesión' }).click();
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByText('Elena Morales')).toHaveCount(0);
    await expect(page.getByText('Control Glucémico')).toHaveCount(0);
  });
});
