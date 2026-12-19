import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const pages = [
  ['首页', '/'],
  ['路线总览', '/route/'],
  ['每日安排', '/route/day-5/'],
  ['城市页', '/cities/weihai/'],
  ['景点页', '/attractions/liugongdao/'],
  ['美食页', '/food/'],
  ['指南页', '/guides/transport/'],
  ['预算页', '/budget/'],
  ['清单页', '/checklist/'],
  ['来源页', '/sources/'],
] as const;

for (const [name, path] of pages) {
  test(`${name} meets automated accessibility checks`, async ({ page }) => {
    await page.goto(path);
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    const details = results.violations.map(
      (violation) =>
        `${violation.id}: ${violation.help} (${violation.nodes.length} 处，例如 ${violation.nodes[0]?.target.join(' ')})`
    );
    expect(details).toEqual([]);
  });
}
