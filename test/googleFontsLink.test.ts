import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { FontSourceLabel } from '../src/components/analyze/FontSourceLabel.tsx';
import { googleFontsUrl } from '../src/lib/googleFonts.ts';
import type { StoredFontMeta } from '../src/types/index.ts';

const render = (font: Partial<StoredFontMeta>) =>
  renderToStaticMarkup(createElement(FontSourceLabel, { font: font as StoredFontMeta }));

test('googleFontsUrl keeps the case and writes spaces as +', () => {
  assert.equal(googleFontsUrl('JetBrains Mono'), 'https://fonts.google.com/specimen/JetBrains+Mono');
});

test('a family of the Google Fonts catalog links to its page in a new tab', () => {
  const html = render({ source: 'google', preferredFamilyName: 'Jet Brains Mono', googleFamily: 'JetBrains Mono' });
  assert.match(html, /href="https:\/\/fonts\.google\.com\/specimen\/JetBrains\+Mono"/);
  assert.match(html, /target="_blank"/);
  assert.match(html, /rel="noopener noreferrer"/);
  assert.match(html, /aria-label="Download from Google Fonts: JetBrains Mono \(opens in a new tab\)"/);
});

test('a Google font that is not in the catalog, or a local font, has no link', () => {
  assert.equal(render({ source: 'google' }), 'Google Fonts');
  assert.equal(render({ source: 'local' }), 'Local');
});
