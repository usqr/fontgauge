import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';

test('the Analyze header links to the Google Fonts page with the exact family name', async ({ page }) => {
  const { fonts } = JSON.parse(readFileSync('dist/google-fonts.json', 'utf8')) as { fonts: { id: string; googleFamily?: string }[] };
  const id = fonts.find((f) => f.googleFamily === 'JetBrains Mono')?.id;
  await page.goto(`/#/analyze/${id}`);
  const link = page.getByRole('link', { name: 'Download from Google Fonts: JetBrains Mono (opens in a new tab)' });
  await expect(link).toHaveAttribute('href', 'https://fonts.google.com/specimen/JetBrains+Mono', { timeout: 30_000 });
});
