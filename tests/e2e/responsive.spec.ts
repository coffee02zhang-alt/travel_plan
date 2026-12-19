import { expect, test } from '@playwright/test';

const paths = [
  '/',
  '/route/',
  '/route/day-2/',
  '/route/day-5/',
  '/cities/weihai/',
  '/attractions/liugongdao/',
  '/food/',
  '/guides/transport/',
  '/budget/',
  '/checklist/',
  '/sources/',
];

for (const width of [360, 768, 1024]) {
  test(`no horizontal scrolling at ${width}px`, async ({ page, isMobile }) => {
    test.skip(isMobile, 'widths below are tested once in the desktop project');
    await page.setViewportSize({ width, height: 900 });
    for (const path of paths) {
      await page.goto(path);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(overflow, `${path} 在 ${width}px 下横向溢出 ${overflow}px`).toBeLessThanOrEqual(1);
      const h1 = page.locator('h1');
      await expect(h1).toBeVisible();
    }
  });
}
