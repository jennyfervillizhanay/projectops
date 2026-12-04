import { expect, test, type Page } from '@playwright/test';
async function signIn(page: Page, username = 'admin') {
  await page.goto('/');
  await page.getByLabel('Usuario', { exact: true }).fill(username);
  await page.getByLabel('Contraseña', { exact: true }).fill(process.env.DEMO_PASSWORD!);
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await expect(page.getByRole('heading', { name: 'Vista general' })).toBeVisible();
}
test('nueve módulos, filtros, temas y exportación', async ({ page }) => {
  await signIn(page);
  await expect(page.getByText('Proyectos activos', { exact: true })).toBeVisible();
  await page.screenshot({
    path: '../docs/vista-general.png',
    fullPage: true,
    animations: 'disabled',
  });
  for (const [path, heading] of [
    ['/portafolio', 'Portafolio'],
    ['/proyectos', 'Proyectos'],
    ['/planificacion', 'Planificación'],
    ['/recursos', 'Recursos y capacidad'],
    ['/hitos', 'Hitos y entregables'],
    ['/presupuesto', 'Presupuestos'],
    ['/informes', 'Informes'],
    ['/configuracion', 'Configuración'],
  ]) {
    await page.goto(path);
    await expect(page.getByRole('heading', { name: heading, exact: true, level: 1 })).toBeVisible();
    if (path === '/planificacion')
      await page.screenshot({
        path: '../docs/planificacion.png',
        fullPage: true,
        animations: 'disabled',
      });
    if (path === '/recursos')
      await page.screenshot({
        path: '../docs/recursos.png',
        fullPage: true,
        animations: 'disabled',
      });
  }
  await page.goto('/proyectos');
  await page.getByLabel('Buscar proyectos').fill('Atlas');
  await expect(page.locator('tbody tr')).toHaveCount(1);
  await page.getByRole('button', { name: /^Filtros/ }).click();
  await page.getByRole('combobox', { name: 'Departamento', exact: true }).selectOption('2');
  await expect(page.locator('tbody tr')).toHaveCount(0);
  await page.getByRole('button', { name: 'Limpiar', exact: true }).click();
  await expect(page.locator('tbody tr')).toHaveCount(6);
  await page.goto('/configuracion');
  await page.getByLabel('Preferencia de tema').selectOption('dark');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.screenshot({
    path: '../docs/tema-oscuro.png',
    fullPage: true,
    animations: 'disabled',
  });
  await page.goto('/portafolio');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar', exact: true }).click();
  await page.getByRole('button', { name: 'Descargar CSV', exact: true }).click();
  expect((await download).suggestedFilename()).toBe('projectops-portafolio.csv');
});
test('proyecto completo desde creación hasta cierre y persistencia', async ({ page }) => {
  await signIn(page, 'pmo');
  await page.getByRole('button', { name: 'Nuevo proyecto', exact: true }).click();
  const modal = page.getByRole('dialog');
  await modal.getByLabel('Nombre del proyecto').fill('Órbita · Validación E2E');
  await modal.getByLabel('Fecha de inicio').fill('2026-12-01');
  await modal.getByLabel('Fecha de fin').fill('2027-01-31');
  await modal.getByLabel('Presupuesto (€)', { exact: true }).fill('12000');
  await modal.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(modal).not.toBeVisible();
  await page.goto('/proyectos');
  await page.getByLabel('Buscar proyectos').fill('Órbita');
  await page
    .getByRole('button', { name: /Órbita · Validación E2E/ })
    .first()
    .click();
  await page.getByRole('button', { name: 'Editar proyecto' }).click();
  await page.getByRole('combobox', { name: 'Estado', exact: true }).selectOption('EN_CURSO');
  await page.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(page.locator('dialog form')).toHaveCount(0);
  await page.getByRole('button', { name: 'Actividades', exact: true }).click();
  await page.getByRole('button', { name: 'Nueva actividad' }).click();
  await page.getByLabel('Nombre de la actividad').fill('Entrega validada');
  await page.getByLabel('Inicio', { exact: true }).fill('2026-12-05');
  await page.getByLabel('Fin', { exact: true }).fill('2026-12-10');
  await page.getByLabel('Avance real (%)').fill('0');
  await page.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(page.locator('dialog form')).toHaveCount(0);
  await page.getByRole('button', { name: 'Línea base', exact: true }).click();
  await page.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(page.locator('dialog form')).toHaveCount(0);
  await page.getByRole('button', { name: 'Cerrar', exact: true }).click();
  await page.goto('/planificacion');
  await page.getByLabel('Buscar proyectos').fill('Órbita');
  const bar = page.getByRole('button', { name: /^Mover Entrega validada/ });
  const bounds = await bar.boundingBox();
  if (!bounds) throw new Error('No se encuentra la actividad en el Gantt');
  await page.mouse.move(bounds.x + 10, bounds.y + 10);
  await page.mouse.down();
  const changed = page.waitForResponse(
    (r) => r.url().includes('/api/tasks/') && r.request().method() === 'PUT',
  );
  await page.mouse.move(bounds.x + 21, bounds.y + 10);
  await page.mouse.up();
  expect((await changed).ok()).toBe(true);
  await expect(bar).toHaveAttribute('title', /08\/12\/2026/);
  await page.locator('.gantt-label').filter({ hasText: 'Entrega validada' }).click();
  await expect(page.getByLabel('Inicio', { exact: true })).toHaveValue('2026-12-08');
  await page.getByLabel('Avance real (%)').fill('100');
  await page.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(page.locator('dialog form')).toHaveCount(0);
  await page.goto('/proyectos');
  await page.getByLabel('Buscar proyectos').fill('Órbita');
  await page
    .getByRole('button', { name: /Órbita · Validación E2E/ })
    .first()
    .click();
  await page.getByRole('button', { name: 'Editar proyecto' }).click();
  await page.getByRole('combobox', { name: 'Estado', exact: true }).selectOption('FINALIZADO');
  await page.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(page.locator('dialog form')).toHaveCount(0);
  await page.getByRole('button', { name: 'Cerrar', exact: true }).click();
  await page.reload();
  await page.getByLabel('Buscar proyectos').fill('Órbita');
  await expect(page.locator('tbody')).toContainText('Finalizado');
});
test('consulta carece de controles de escritura y la API deniega', async ({ page }) => {
  await signIn(page, 'consulta');
  await expect(page.getByRole('button', { name: 'Nuevo proyecto', exact: true })).toHaveCount(0);
  const status = await page.evaluate(async () => {
    const csrf = await fetch('/api/csrf').then((r) => r.json());
    return (
      await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', [csrf.header]: csrf.token },
        body: JSON.stringify({ name: 'No autorizado' }),
      })
    ).status;
  });
  expect(status).toBe(403);
});
test('vista móvil sin desbordamiento de la página', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.getByRole('button', { name: 'Abrir navegación' }).click();
  await page.getByRole('link', { name: 'Recursos y capacidad', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Recursos y capacidad', exact: true }),
  ).toBeVisible();
  await page.screenshot({ path: '../docs/movil.png', fullPage: true, animations: 'disabled' });
});
