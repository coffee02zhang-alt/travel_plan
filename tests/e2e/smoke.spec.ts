import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { parse } from 'yaml';
import { summarizeBudget } from '../../src/lib/budget';

const budgetData = parse(readFileSync('content/budget.yaml', 'utf8'));
const summary = summarizeBudget(budgetData);
const yuan = (amount: number) => `¥${amount.toLocaleString('zh-CN')}`;
const attractionSlugs = readdirSync('content/attractions')
  .filter((file) => file.endsWith('.md'))
  .map((file) => file.replace(/\.md$/, ''));
const foodCount = readdirSync('content/food').filter((file) => file.endsWith('.md')).length;

const keyPages = [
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

test('home shows the trip, price and route', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('泰山、海风');
  await expect(page.getByText('泰安').first()).toBeVisible();
  await expect(page.getByText(yuan(summary.cap)).first()).toBeVisible();
  await page.getByRole('link', { name: '七天行程' }).first().click();
  await expect(page).toHaveURL(/\/route\/$/);
  await expect(page.getByRole('heading', { name: '七天路线', level: 1 })).toBeVisible();
});

test('can open a day from the route overview', async ({ page }) => {
  await page.goto('/route/');
  await page.getByRole('link', { name: '看第 5 天' }).first().click();
  await expect(page).toHaveURL(/\/route\/day-5\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('上午上岛');
  await expect(page.getByText('21:30').first()).toBeVisible();
  await expect(page.getByText('威海港国际客运中心').first()).toBeVisible();
});

test('budget page shows planned costs, buffer and optional add-on separately', async ({ page }) => {
  await page.goto('/budget/');
  await expect(page.getByText(yuan(summary.plannedCosts)).first()).toBeVisible();
  await expect(page.getByText(yuan(summary.cap)).first()).toBeVisible();
  await expect(page.getByText('机动金和可选加项')).toBeVisible();
  if (summary.optionalItems.length > 0) {
    await expect(page.getByText(`+${yuan(summary.optionalItems[0].amount)}`)).toBeVisible();
  } else {
    await expect(page.getByText('目前没有可选加项。')).toBeVisible();
  }
  await expect(page.getByText('不计入计划支出').first()).toBeVisible();
});

test('checklist persists on this device and can be cleared', async ({ page }) => {
  await page.goto('/checklist/');
  const first = page.locator('input[data-item]').first();
  await first.check({ force: true });
  await expect(page.locator('[data-progress]')).toContainText('已完成 1 /');
  await page.reload();
  await expect(first).toBeChecked();
  await expect(page.locator('[data-progress]')).toContainText('已完成 1 /');

  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: '清空勾选' }).click();
  await expect(first).not.toBeChecked();
  await expect(page.locator('[data-progress]')).toContainText('已完成 0 /');
});

test('content remains readable without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/route/day-5/');
  await expect(page.getByText('刘公岛客运中心').first()).toBeVisible();
  await expect(page.getByText('21:30').first()).toBeVisible();
  await page.goto('/budget/');
  await expect(page.getByText(yuan(summary.plannedCosts)).first()).toBeVisible();
  await context.close();
});

test('key pages do not scroll sideways', async ({ page }) => {
  for (const path of keyPages) {
    await page.goto(path);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflow, `${path} 横向溢出 ${overflow}px`).toBeLessThanOrEqual(1);
  }
});

test('mobile menu opens and navigates', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'mobile only');
  await page.goto('/');
  const menu = page.locator('details.mobile-menu');
  await menu.locator('summary').click();
  const budgetLink = menu.getByRole('link', { name: '预算' });
  await expect(budgetLink).toBeVisible();
  await budgetLink.click();
  await expect(page).toHaveURL(/\/budget\/$/);
  const share = Math.round((summary.plannedCosts / summary.cap) * 100);
  await expect(page.getByText(`占上限 ${share}%`)).toBeVisible();
});

test('favicon and social image are present', async ({ page }) => {
  await page.goto('/');
  const icon = await page.locator('link[rel="icon"]').getAttribute('href');
  expect(icon).toMatch(/favicon\.svg$/);
  const iconResponse = await page.request.get(icon!);
  expect(iconResponse.ok()).toBe(true);
  const social = await page.locator('meta[property="og:image"]').getAttribute('content');
  expect(social).toMatch(/og-default\.png$/);
});

test('every attraction and food entry shows an image with alt text and credit', async ({
  page,
}) => {
  for (const [path, selector, cardSelector, creditSelector, expected] of [
    ['/attractions/', '.mosaic-art img', '.mosaic-card', '.mosaic-credit', attractionSlugs.length],
    ['/food/', '.food-art img', '.food-row', '.food-art figcaption', foodCount],
  ] as const) {
    await page.goto(path);
    const cards = page.locator(cardSelector);
    const images = page.locator(selector);
    expect(await cards.count()).toBe(expected);
    expect(await images.count()).toBe(expected);
    for (let index = 0; index < expected; index += 1) {
      const image = images.nth(index);
      await image.scrollIntoViewIfNeeded();
      await expect
        .poll(() => image.evaluate((element) => (element as HTMLImageElement).naturalWidth))
        .toBeGreaterThan(0);
      expect((await image.getAttribute('alt'))?.trim().length).toBeGreaterThan(0);
      const box = await image.boundingBox();
      expect(box).not.toBeNull();
      const ratio = box!.width / box!.height;
      expect(ratio, `${path} 第 ${index + 1} 张图宽高比异常`).toBeGreaterThan(1.2);
      expect(ratio, `${path} 第 ${index + 1} 张图宽高比异常`).toBeLessThan(1.45);
      expect(
        (await cards.nth(index).locator(creditSelector).innerText()).trim().length
      ).toBeGreaterThan(0);
    }
  }

  await page.goto('/');
  for (const image of await page.locator('.shot img').all()) {
    await expect
      .poll(() => image.evaluate((element) => (element as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(0);
  }
  expect(await page.locator('.hero-credit').innerText()).toContain('CC BY');

  for (const slug of attractionSlugs) {
    await page.goto(`/attractions/${slug}/`);
    const image = page.locator('.cover img');
    await expect
      .poll(() => image.evaluate((element) => (element as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(0);
    expect((await page.locator('.cover figcaption').innerText()).trim().length).toBeGreaterThan(0);
  }

  for (const slug of ['taian', 'weihai', 'dalian']) {
    await page.goto(`/cities/${slug}/`);
    const image = page.locator('.city-cover img');
    await expect
      .poll(() => image.evaluate((element) => (element as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(0);
    expect(
      (await page.locator('.city-cover figcaption').innerText()).trim().length
    ).toBeGreaterThan(0);
  }
});
