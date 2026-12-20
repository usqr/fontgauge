// The display settings of the Library (`fa:librarySettings`): the content width and the tile preview text.
import { readJson, writeJson } from './storage';

/** The content widths, with their labels. The CSS value is in `WIDTH_CSS`. */
export const CONTENT_WIDTHS = [['1440', '1440 px'], ['1600', '1600 px'], ['full', 'Full']] as const;
export type ContentWidth = (typeof CONTENT_WIDTHS)[number][0];

export const WIDTH_CSS: Record<ContentWidth, string> = { 1440: '1440px', 1600: '1600px', full: 'none' };

export interface LibrarySettings {
  contentWidth: ContentWidth;
  /** An empty text shows the name of each family. */
  previewText: string;
}

export const DEFAULT_SETTINGS: LibrarySettings = { contentWidth: '1600', previewText: '' };
export const MAX_PREVIEW_LENGTH = 60;

const SETTINGS_KEY = 'fa:librarySettings';
const SHORT_LENGTH = 3;

/** Changes each stored value that is not valid to its default value. */
export function restoreSettings(stored: unknown): LibrarySettings {
  const { contentWidth, previewText } = (stored ?? {}) as Record<string, unknown>;
  return {
    contentWidth: CONTENT_WIDTHS.find(([w]) => w === contentWidth)?.[0] ?? DEFAULT_SETTINGS.contentWidth,
    previewText: typeof previewText === 'string' ? previewText.slice(0, MAX_PREVIEW_LENGTH) : DEFAULT_SETTINGS.previewText,
  };
}

export const readSettings = () => restoreSettings(readJson(SETTINGS_KEY));
export const writeSettings = (settings: LibrarySettings) => writeJson(SETTINGS_KEY, settings);

/** A short text, for example "Aa", fits in the small tiles at the large specimen size. */
export function isShortText(text: string): boolean {
  const n = [...text.trim()].length;
  return n > 0 && n <= SHORT_LENGTH;
}
