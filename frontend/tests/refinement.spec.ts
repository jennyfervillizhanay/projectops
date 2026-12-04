import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import ExcelJS from 'exceljs';
import { readFile, mkdir } from 'node:fs/promises';
async function signIn(page: Page, user = 'admin') {
  await page.goto('/');
  await page.getByLabel('Usuario', { exact: true }).fill(user);
  await page.getByLabel('Contraseña', { exact: true }).fill(process.env.DEMO_PASSWORD!);
  await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Vista general', exact: true })).toBeVisible();
}
const routes = [
  '/',
  '/portafolio',
  '/proyectos',
  '/tareas',
  '/planificacion',
  '/calendario',
  '/recursos',
  '/hitos',
  '/presupuesto',
  '/cambios',
  '/control',
  '/decisiones',
  '/riesgos',
  '/comites',
  '/informes',
  '/favoritos',
  '/perfil',
  '/configuracion',
  '/proyectos/1',
];
test('login minimalista, recuperación local y teclado', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.login-card')).toHaveCount(0);
  await page.getByLabel('Contraseña', { exact: true }).fill('ejemplo');
  await page.getByRole('button', { name: 'Mostrar contraseña' }).click();
  await expect(page.getByLabel('Contraseña', { exact: true })).toHaveAttribute('type', 'text');
  await page.getByRole('button', { name: '¿Has olvidado la contraseña?' }).click();
  await expect(page.getByRole('dialog')).toContainText('reset-password');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  const a = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(a.violations).toEqual([]);
});
test('perfil persistente, fotografía y cambio de contraseña con cierre de sesión', async ({
  page,
}) => {
  await signIn(page, 'pmo');
  await page.getByTitle('Menú de usuario', { exact: true }).click();
  await page.getByRole('link', { name: 'Mi perfil', exact: true }).click();
  await page.getByLabel('Cargo profesional', { exact: true }).fill('Responsable de planificación');
  await page.getByRole('button', { name: 'Guardar perfil', exact: true }).click();
  await expect(page.getByText('Perfil guardado.', { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('Cargo profesional', { exact: true })).toHaveValue(
    'Responsable de planificación',
  );
  const photo = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aO6sAAAAASUVORK5CYII=',
    'base64',
  );
  await page
    .getByLabel('Seleccionar fotografía')
    .setInputFiles({ name: 'avatar.png', mimeType: 'image/png', buffer: photo });
  await expect(page.locator('.profile-photo img')).toHaveAttribute('src', /^blob:/);
  await page.getByRole('button', { name: 'Guardar foto', exact: true }).click();
  await expect(page.getByText('Fotografía guardada.', { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.locator('.profile-photo img')).toHaveAttribute('src', /^\/api\/profile\/photo/);
  page.once('dialog', (d) => void d.accept());
  await page.getByRole('button', { name: 'Eliminar foto', exact: true }).click();
  await expect(page.getByText('Fotografía eliminada.', { exact: true })).toBeVisible();
  await expect(page.locator('.profile-photo img')).toHaveCount(0);
  await page.getByLabel('Contraseña actual', { exact: true }).fill(process.env.DEMO_PASSWORD!);
  await page.getByLabel('Nueva contraseña', { exact: true }).fill('NuevaClaveAislada2026!');
  await page
    .getByLabel('Confirmar nueva contraseña', { exact: true })
    .fill('NuevaClaveAislada2026!');
  await page.getByRole('button', { name: 'Cambiar contraseña', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Iniciar sesión en ProjectOps' })).toBeVisible();
  await page.getByLabel('Usuario', { exact: true }).fill('pmo');
  await page.getByLabel('Contraseña', { exact: true }).fill('NuevaClaveAislada2026!');
  await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Vista general', exact: true })).toBeVisible();
  // Restore only this isolated test account for subsequent test cases.
  await page.goto('/perfil');
  await page.getByLabel('Contraseña actual', { exact: true }).fill('NuevaClaveAislada2026!');
  await page.getByLabel('Nueva contraseña', { exact: true }).fill(process.env.DEMO_PASSWORD!);
  await page
    .getByLabel('Confirmar nueva contraseña', { exact: true })
    .fill(process.env.DEMO_PASSWORD!);
  await page.getByRole('button', { name: 'Cambiar contraseña', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Iniciar sesión en ProjectOps' })).toBeVisible();
});
test('preferencias persistentes, búsqueda contextual y menú neutral', async ({ page }) => {
  await signIn(page, 'consulta');
  await page.goto('/configuracion');
  await expect(page.getByRole('button', { name: 'Administración', exact: true })).toHaveCount(0);
  await page.getByLabel('Preferencia de tema').selectOption('dark');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Contraer navegación', exact: true }).click();
  await expect(page.locator('.sidebar')).toHaveClass(/collapsed/);
  await page.reload();
  await expect(page.locator('.sidebar')).toHaveClass(/collapsed/);
  await page.getByRole('button', { name: 'Expandir navegación', exact: true }).click();
  await page.goto('/tareas');
  await expect(page.locator('main input[type="text"],main input:not([type])')).toHaveCount(1);
  await page.getByLabel('Buscar tareas', { exact: true }).fill('PRJ-001');
  await expect(page.locator('.task-card')).toHaveCount(4);
  await page.getByLabel('Buscar tareas', { exact: true }).fill('T-1 ');
  await expect(page.locator('.task-card')).toHaveCount(1);
  await page.getByRole('button', { name: 'Acciones T-1', exact: true }).click();
  const menu = page.locator('.action-popover:popover-open');
  await expect(menu).toBeVisible();
  await page.screenshot({ path: '../docs/menu-contextual-oscuro.png', fullPage: true });
  await page.keyboard.press('Escape');
  await expect(menu).toHaveCount(0);
  await page.getByRole('button', { name: 'Acciones T-1', exact: true }).click();
  await page.getByRole('button', { name: 'Ver detalle', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
});
test('PDF y XLSX reales respetan filtros, tipos y totales', async ({ page }) => {
  test.setTimeout(90000);
  await signIn(page);
  await page.goto('/portafolio');
  await page.getByLabel('Buscar proyectos', { exact: true }).fill('Atlas');
  const snapshot = await page.request.get('/api/workspace').then((r) => r.json());
  const expectedProgress =
    Number(snapshot.projects.find((p: { code: string }) => p.code === 'PRJ-001').progress) / 100;
  await mkdir('../docs/ejemplos', { recursive: true });
  for (const format of ['XLSX', 'PDF', 'CSV']) {
    await page.getByRole('button', { name: 'Exportar', exact: true }).click();
    const promise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Descargar ' + format, exact: true }).click();
    const download = await promise;
    const name = download.suggestedFilename();
    expect(name).toMatch(new RegExp('\\.' + format.toLowerCase() + '$'));
    const target = '../docs/ejemplos/' + name;
    await download.saveAs(target);
    const bytes = await readFile(target);
    if (format === 'XLSX') {
      const book = new ExcelJS.Workbook();
      await book.xlsx.readFile(target);
      const sheet = book.getWorksheet('Portafolio')!;
      expect(sheet.getCell('B7').value).toBe('PRJ-001');
      expect(sheet.getCell('C7').value).toContain('Atlas');
      expect(sheet.getCell('F7').value).toBeInstanceOf(Date);
      expect(sheet.getCell('G7').value).toBeCloseTo(expectedProgress, 8);
      expect(sheet.getCell('I7').value).toBe(245000);
      expect(sheet.getCell('I9').value).toEqual({ formula: 'SUM(I7:I7)', result: 245000 });
      expect(sheet.getTables()).toHaveLength(1);
      expect(book.worksheets).toHaveLength(2);
    } else if (format === 'PDF') expect(bytes.subarray(0, 5).toString()).toBe('%PDF-');
    else {
      expect(bytes.toString()).toContain('Atlas');
      expect(bytes.toString()).not.toContain('Nexo');
    }
  }
});
for (const theme of ['light', 'dark'])
  test(`accesibilidad AA ${theme}, rutas y reflujo`, async ({ page }) => {
    test.setTimeout(240000);
    await signIn(page);
    await page.goto('/configuracion');
    await page.getByLabel('Preferencia de tema').selectOption(theme);
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    const issues = [];
    for (const route of routes) {
      await page.goto(route);
      await expect(page.locator('.loading')).toHaveCount(0);
      await expect(page.locator('main')).toBeVisible();
      const result = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      for (const v of result.violations)
        issues.push({
          route,
          id: v.id,
          targets: v.nodes.map((n) => n.target),
          summary: v.nodes.map((n) => n.failureSummary),
        });
    }
    expect(issues).toEqual([]);
    await page.setViewportSize({ width: 720, height: 450 });
    for (const route of ['/', '/perfil', '/configuracion', '/portafolio']) {
      await page.goto(route);
      await expect(page.locator('.loading')).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        721,
      );
    }
  });

test('exportación de calendario respeta el día y tareas respeta su ámbito', async ({
  page,
}, info) => {
  await signIn(page);
  await page.goto('/tareas');
  await page.getByLabel('Buscar tareas', { exact: true }).fill('T-1 ');
  async function workbook() {
    await page.getByRole('button', { name: 'Exportar', exact: true }).click();
    const pending = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Descargar XLSX', exact: true }).click();
    const d = await pending;
    const path = info.outputPath(d.suggestedFilename());
    await d.saveAs(path);
    const b = new ExcelJS.Workbook();
    await b.xlsx.readFile(path);
    return b;
  }
  const tasks = await workbook();
  expect(tasks.getWorksheet('Resumen ejecutivo')!.getCell('C6').value).toBe(1);
  expect(tasks.getWorksheet('Planificación')!.getCell('B7').value).toBe('T-1');
  await page.goto('/calendario');
  await page.getByRole('button', { name: 'Día', exact: true }).click();
  await page.getByLabel('Fecha del calendario', { exact: true }).fill('2026-12-17');
  const calendar = await workbook();
  const scope = String(calendar.getWorksheet('Resumen ejecutivo')!.getCell('C4').value);
  expect(scope).toContain('Desde 2026-12-17');
  expect(scope).toContain('Hasta 2026-12-17');
  const sheet = calendar.getWorksheet('Calendario')!;
  let count = 0;
  sheet.eachRow((row, n) => {
    if (n < 7 || !row.getCell(2).value) return;
    const start = row.getCell(5).value as Date,
      end = row.getCell(6).value as Date;
    expect(start.getTime()).toBeLessThanOrEqual(Date.parse('2026-12-17T12:00:00Z'));
    expect(end.getTime()).toBeGreaterThanOrEqual(Date.parse('2026-12-17T12:00:00Z'));
    count++;
  });
  expect(count).toBeGreaterThan(0);
});
