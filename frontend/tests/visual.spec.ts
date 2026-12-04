import { expect, test } from '@playwright/test';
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
  '/configuracion',
  '/perfil',
  '/proyectos/1',
];
for (const width of [1920, 1440, 1280, 768, 390])
  for (const theme of ['light', 'dark'])
    test(`revisión visual ${width} ${theme}`, async ({ page }, info) => {
      test.setTimeout(180000);
      await page.setViewportSize({
        width,
        height: width === 1920 ? 1080 : width === 1440 ? 900 : 800,
      });
      await page.goto('/');
      await page.evaluate((theme) => localStorage.setItem('projectops-theme', theme), theme);
      await page.reload();
      await expect(
        page.getByRole('heading', { name: 'Iniciar sesión en ProjectOps', exact: true }),
      ).toBeVisible();
      if (width === 1440)
        await page.screenshot({
          path: `../docs/acceso${theme === 'dark' ? '-oscuro' : ''}.png`,
          fullPage: true,
          animations: 'disabled',
        });
      await page.getByLabel('Usuario', { exact: true }).fill('admin');
      await page.getByLabel('Contraseña', { exact: true }).fill(process.env.DEMO_PASSWORD!);
      await page.getByRole('button', { name: 'Iniciar sesión' }).click();
      await expect(page.getByRole('heading', { name: 'Vista general', exact: true })).toBeVisible();
      await page.goto('/configuracion');
      await page.getByLabel('Preferencia de tema').selectOption(theme);
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      for (const route of routes) {
        await page.goto(route);
        await expect(page.locator('main')).toBeVisible();
        await expect(page.locator('.loading')).toHaveCount(0);
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
          route,
        ).toBeLessThanOrEqual(width + 1);
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        if (route === '/perfil')
          await expect(
            page.getByRole('heading', { name: 'Datos personales', exact: true }),
          ).toBeVisible();
        const slug = route === '/' ? 'vista-general' : route.replaceAll('/', '-').slice(1);
        await page.screenshot({
          path: info.outputPath(`${slug}.png`),
          fullPage: true,
          animations: 'disabled',
        });
        if (width === 1440) {
          const names: Record<string, string> = {
            '/': 'vista-general',
            '/portafolio': 'portafolio',
            '/tareas': 'kanban',
            '/planificacion': 'planificacion',
            '/calendario': 'calendario',
            '/recursos': 'recursos',
            '/control': 'gobernanza',
            '/proyectos/1': 'proyecto',
            '/configuracion': 'configuracion',
            '/perfil': 'perfil',
          };
          if (names[route])
            await page.screenshot({
              path: `../docs/${names[route]}${theme === 'dark' ? '-oscuro' : ''}.png`,
              fullPage: true,
              animations: 'disabled',
            });
        }
        if (width === 1440 && theme === 'light' && route === '/proyectos') {
          await page
            .getByRole('button', { name: /Atlas · Migración cloud/ })
            .first()
            .click();
          await expect(page.getByRole('dialog')).toBeVisible();
          await page.screenshot({
            path: '../docs/panel-lateral.png',
            fullPage: true,
            animations: 'disabled',
          });
          await page.keyboard.press('Escape');
        }
      }
      expect(errors).toEqual([]);
    });
