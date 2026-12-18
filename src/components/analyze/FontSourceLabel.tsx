import type { StoredFontMeta } from '../../types';
import { googleFontsUrl } from '../../lib/googleFonts';

/** Where a library font comes from, with a link to the download page if Google Fonts has the family. */
export function FontSourceLabel({ font }: { font: StoredFontMeta }) {
  if (font.source !== 'google') return <>Local</>;
  if (!font.googleFamily) return <>Google Fonts</>;
  return (
    <a
      href={googleFontsUrl(font.googleFamily)} target="_blank" rel="noopener noreferrer"
      aria-label={`Download from Google Fonts: ${font.googleFamily} (opens in a new tab)`}
    >
      Download from Google Fonts
    </a>
  );
}
