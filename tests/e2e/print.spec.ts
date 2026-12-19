import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 794, height: 1123 });
});

test('day page prints without site navigation and with source URLs', async ({ page }) => {
  await page.goto('/route/day-5/');
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.site-header')).toBeHidden();
  await expect(page.locator('.site-footer')).toBeHidden();
  await expect(page.locator('.breadcrumb')).toBeHidden();
  await expect(page.locator('.day-aside')).toBeHidden();
  await expect(page.getByRole('heading', { name: '当天安排' })).toBeVisible();
  await expect(page.locator('.sources .url').first()).toBeVisible();
  await expect(page.locator('.sources .url').first()).toContainText('https://');
});

test('budget and checklist print their content without controls', async ({ page }) => {
  await page.goto('/budget/');
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.budget-aside')).toBeHidden();
  await expect(page.getByRole('heading', { name: '费用', level: 1 })).toBeVisible();
  await expect(page.getByText('计划支出').first()).toBeVisible();

  await page.goto('/checklist/');
  await page.emulateMedia({ media: 'print' });
  await expect(page.getByRole('button', { name: '清空勾选' })).toBeHidden();
  await expect(page.locator('input[data-item]').first()).toBeVisible();
});
