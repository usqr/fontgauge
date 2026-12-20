import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SETTINGS, isShortText, MAX_PREVIEW_LENGTH, restoreSettings,
} from '../src/lib/librarySettings.ts';

test('without stored settings the width is 1600 and the preview text is empty', () => {
  assert.deepEqual(restoreSettings(null), { contentWidth: '1600', previewText: '' });
});

test('valid stored settings stay the same', () => {
  const stored = { contentWidth: '1440', previewText: 'Hamburgefonstiv' };
  assert.deepEqual(restoreSettings(stored), stored);
});

test('each value that is not valid gets its default value', () => {
  assert.deepEqual(restoreSettings({ contentWidth: '9999', previewText: 'Ag' }), { contentWidth: '1600', previewText: 'Ag' });
  assert.deepEqual(restoreSettings({ contentWidth: 'full', previewText: 7 }), { contentWidth: 'full', previewText: '' });
  for (const bad of ['text', 3, [], undefined]) assert.deepEqual(restoreSettings(bad), DEFAULT_SETTINGS);
});

test('a stored text that is too long is cut to the limit', () => {
  assert.equal(restoreSettings({ previewText: 'x'.repeat(500) }).previewText.length, MAX_PREVIEW_LENGTH);
});

test('a short text has 1 to 3 characters, without the spaces around it', () => {
  assert.equal(isShortText('Aa'), true);
  assert.equal(isShortText(' Rag '), true);
  assert.equal(isShortText('👍👍👍'), true);
  assert.equal(isShortText('Ragg'), false);
  assert.equal(isShortText(''), false);
  assert.equal(isShortText('   '), false);
});
