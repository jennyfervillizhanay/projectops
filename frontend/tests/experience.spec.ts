import { expect, test, type Page } from '@playwright/test';
async function signIn(page: Page, user = 'admin') {
  await page.goto('/');
  await page.getByLabel('Usuario', { exact: true }).fill(user);
  await page.getByLabel('Contraseña', { exact: true }).fill(process.env.DEMO_PASSWORD!);
  await page.getByRole('button', { name: 'Entrar en ProjectOps' }).click();
  await expect(page.getByRole('heading', { name: 'Vista general', exact: true })).toBeVisible();
}
test('búsqueda, favoritos persistidos y espacio de proyecto', async ({ page }) => {
  await signIn(page);
  await page.keyboard.press('Control+k');
  await page.getByLabel('Búsqueda global').fill('Atlas');
  await expect(page.getByRole('button', { name: /Atlas · Migración cloud PRJ-001/ })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.goto('/portafolio');
  const favorite = page.getByRole('button', { name: 'Favorito Atlas · Migración cloud' });
  await favorite.click();
  await expect(favorite).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(
    page.getByRole('button', { name: 'Favorito Atlas · Migración cloud' }),
  ).toHaveAttribute('aria-pressed', 'true');
  await page.goto('/favoritos');
  await expect(page.locator('.project-card')).toHaveCount(1);
  await page.goto('/proyectos/1');
  for (const tab of [
    'Planificación',
    'EDT',
    'Equipo',
    'Matriz RACI',
    'Presupuesto',
    'Hitos',
    'Dependencias y bloqueos',
    'Decisiones',
    'Actividad',
  ]) {
    await page.locator('.detail-tabs').getByRole('button', { name: tab, exact: true }).click();
    await expect(page.locator('.project-workspace')).toBeVisible();
  }
  await page.goto('/portafolio');
  await page.getByRole('button', { name: 'Favorito Atlas · Migración cloud' }).click();
});
test('Kanban arrastrable con persistencia, calendario y registro de decisiones', async ({
  page,
}) => {
  await signIn(page, 'pmo');
  await page.goto('/tareas');
  const card = page.locator('.task-card').filter({ hasText: 'T-1 ·' });
  await expect(card).toBeVisible();
  await card.dragTo(page.locator('.kanban-column[aria-label="En revisión"]'));
  await expect(
    page
      .locator('.kanban-column[aria-label="En revisión"] .task-card')
      .filter({ hasText: 'T-1 ·' }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page
      .locator('.kanban-column[aria-label="En revisión"] .task-card')
      .filter({ hasText: 'T-1 ·' }),
  ).toBeVisible();
  await page.goto('/calendario');
  for (const name of ['Día', 'Semana', 'Mes', 'Agenda']) {
    await page.getByRole('button', { name, exact: true }).click();
    await expect(
      page.getByRole('heading', { name: 'Calendario de planificación', exact: true }),
    ).toBeVisible();
  }
  await page.goto('/decisiones');
  await page.getByRole('button', { name: 'Nuevo registro' }).click();
  await page.getByLabel('Título', { exact: true }).fill('Decisión de validación E2E');
  await page
    .getByLabel('Contexto y descripción')
    .fill('Validar trazabilidad del acuerdo de arquitectura.');
  await page.getByLabel('Alternativas consideradas').fill('Despliegue gradual o completo.');
  await page
    .getByLabel('Impacto y próximas acciones')
    .fill('Revisar el despliegue en el próximo comité.');
  await page.getByRole('button', { name: 'Guardar registro' }).click();
  await expect(page.getByText('Decisión de validación E2E', { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText('Decisión de validación E2E', { exact: true })).toBeVisible();
});
