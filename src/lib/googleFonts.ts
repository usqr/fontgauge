/** The Google Fonts page of a family, which has the download. `family` is the exact catalog name. */
export function googleFontsUrl(family: string): string {
  return `https://fonts.google.com/specimen/${encodeURIComponent(family).replace(/%20/g, '+')}`;
}
