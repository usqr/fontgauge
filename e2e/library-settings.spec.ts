import { test, expect, type Page } from '@playwright/test';

const tiles = (page: Page) => page.locator('[data-testid="grid-card"]');
const specimen = (page: Page) => tiles(page).first().locator('[data-testid="grid-card-preview"]');
const cog = (page: Page) => page.getByRole('button', { name: 'Library settings' });
const dialog = (page: Page) => page.getByRole('dialog', { name: 'Library settings' });
const gridWidth = (page: Page) => page.locator('.grid-scroll').evaluate((el) => el.getBoundingClientRect().width);
const tileWidth = (page: Page) => tiles(page).first().evaluate((el) => el.getBoundingClientRect().width);

test.describe('Library settings', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 2560, height: 1200 });
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await expect(tiles(page).first()).toBeVisible({ timeout: 20000 });
  });

  test('the default preview text is the family name', async ({ page }) => {
    const name = await tiles(page).first().locator('.tile-name').innerText();
    await expect(specimen(page)).toHaveText(name);
  });

  test('a custom text shows on the tiles, stays after a reload, and Reset removes it', async ({ page }) => {
    const name = await tiles(page).first().locator('.tile-name').innerText();
    await cog(page).click();
    await expect(page.getByLabel('Preview text', { exact: true })).toBeFocused();
    await page.keyboard.type('Hamburgefonstiv');
    await expect(specimen(page)).toHaveText('Hamburgefonstiv');

    await page.reload();
    await expect(specimen(page)).toHaveText('Hamburgefonstiv', { timeout: 20000 });
    await cog(page).click();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await expect(page.getByLabel('Preview text', { exact: true })).toBeFocused();
    await expect(specimen(page)).toHaveText(name);
  });

  test('a short text uses the small tiles', async ({ page }) => {
    const wide = await tileWidth(page);
    expect(wide).toBeGreaterThanOrEqual(280);
    await cog(page).click();
    await page.getByLabel('Preview text', { exact: true }).fill('Aa');
    await expect(page.locator('.tile-grid')).toHaveClass(/is-short/);
    expect(await tileWidth(page)).toBeLessThan(wide);
  });

  test('a wide short text stays on one line in the grid and the list', async ({ page }) => {
    await cog(page).click();
    await page.getByLabel('Preview text', { exact: true }).fill('WWW');
    await page.keyboard.press('Escape');
    const texts = page.locator('.is-short .specimen-text');
    await expect(texts.first()).toHaveText('WWW');
    const wrapped = () => texts.evaluateAll((els) => els.filter((el) => el.clientHeight > 1.5 * parseFloat(getComputedStyle(el).fontSize)).length);
    expect(await wrapped()).toBe(0);
    await page.locator('[data-testid="view-list"]').click();
    expect(await wrapped()).toBe(0);
  });

  test('a narrow list row shows the full family name', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.locator('[data-testid="view-list"]').click();
    const cut = await page.locator('.tile-name').evaluateAll((els) => els.slice(0, 100).filter((el) => el.scrollWidth > el.clientWidth).length);
    expect(cut).toBe(0);
  });

  test('the content width is 1600 px, and the setting changes it and stays after a reload', async ({ page }) => {
    expect(await gridWidth(page)).toBe(1600);
    await cog(page).click();
    await page.getByRole('radio', { name: '1440 px' }).check({ force: true });
    expect(await gridWidth(page)).toBe(1440);

    await page.reload();
    await expect(tiles(page).first()).toBeVisible({ timeout: 20000 });
    expect(await gridWidth(page)).toBe(1440);
    await cog(page).click();
    await page.getByRole('radio', { name: 'Full' }).check({ force: true });
    expect(await gridWidth(page)).toBeGreaterThan(2200);
  });

  test('the cog closes the open popover, and Escape gives the focus back to it', async ({ page }) => {
    await cog(page).click();
    await expect(dialog(page)).toBeVisible();
    await cog(page).click();
    await expect(dialog(page)).toHaveCount(0);

    await cog(page).click();
    await expect(dialog(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog(page)).toHaveCount(0);
    await expect(cog(page)).toBeFocused();
  });
});
