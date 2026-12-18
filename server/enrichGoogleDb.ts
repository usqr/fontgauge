/**
 * Patches `classTags`, `colorFormats` and `googleFamily` into google-fonts-db.json,
 * without a full rebuild. It reads the cloned google-fonts/ repo: tags/all/families.csv,
 * the METADATA.pb of each family folder, and the table directory of each font file.
 * It also downloads the catalog of fonts.google.com, because the repo has families
 * that the site does not show.
 *
 * Usage: npm run enrich:google-db
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { FontDatabase, StoredFont } from './database.js';
import { classTagsFor, parseFamiliesCsv, parseMetadataPb, type FamilyMetadata } from './classTags.js';
import { detectColorFormats } from './colorTables.js';

const CATALOG_URL = 'https://fonts.google.com/metadata/fonts';

export interface EnrichStats {
  /** Family folders without METADATA.pb: their fonts keep their old `classTags`. */
  missingMeta: number;
  /** Fonts whose file is missing: they keep their old `colorFormats`. */
  missingFiles: number;
}

function readMetadata(repoDir: string, dir: string): FamilyMetadata | null {
  const file = path.join(repoDir, dir, 'METADATA.pb');
  return fs.existsSync(file) ? parseMetadataPb(fs.readFileSync(file, 'utf8')) : null;
}

/** The family name of a font folder. A `static/` folder has no METADATA.pb, so the name comes from its parent. */
function readFamilyName(repoDir: string, dir: string): string | null {
  const familyDir = path.basename(dir) === 'static' ? path.dirname(dir) : dir;
  return readMetadata(repoDir, familyDir)?.name ?? null;
}

/** Sets `key` to `value`, or removes it when the list is empty. */
function withList<K extends 'classTags' | 'colorFormats'>(font: StoredFont, key: K, value: NonNullable<StoredFont[K]>): StoredFont {
  const out = { ...font };
  delete out[key];
  return value.length > 0 ? { ...out, [key]: value } : out;
}

/** A `static/` folder can have files of a different family (Ligconsolata in Inconsolata). */
function isOfFamily(filePath: string, name: string): boolean {
  if (path.basename(path.dirname(filePath)) !== 'static') return true;
  return path.basename(filePath).toLowerCase().startsWith(name.replaceAll(' ', '').toLowerCase());
}

function withGoogleFamily(font: StoredFont, name: string, catalog: ReadonlySet<string>): StoredFont {
  const out = { ...font };
  delete out.googleFamily;
  return catalog.has(name) && isOfFamily(font.filePath, name) ? { ...out, googleFamily: name } : out;
}

/** The family names in the response of `CATALOG_URL`. Text before the JSON (an XSSI guard) is ignored. */
export function parseCatalog(text: string): Set<string> {
  const { familyMetadataList } = JSON.parse(text.slice(text.indexOf('{'))) as { familyMetadataList?: { family: string }[] };
  // An empty catalog would remove each link.
  if (!familyMetadataList?.length) throw new Error('The Google Fonts catalog has no families.');
  return new Set(familyMetadataList.map((f) => f.family));
}

async function fetchCatalog(): Promise<Set<string>> {
  const res = await fetch(CATALOG_URL);
  if (!res.ok) throw new Error(`${CATALOG_URL} gave status ${res.status}.`);
  return parseCatalog(await res.text());
}

/**
 * Returns the fonts with fresh `classTags`, `colorFormats` and `googleFamily`.
 * A font keeps its old value when the source (METADATA.pb or the font file) is
 * missing. `catalog` has the family names that fonts.google.com shows.
 */
export function enrichFonts(fonts: StoredFont[], repoDir: string, catalog: ReadonlySet<string>): { fonts: StoredFont[]; stats: EnrichStats } {
  const csvFile = path.join(repoDir, 'tags/all/families.csv');
  // Without the CSV, each font would lose its Google tags. Stop, and keep the DB as it is.
  if (!fs.existsSync(csvFile)) throw new Error(`Missing ${csvFile}: the Google tags would be lost.`);
  const googleTags = parseFamiliesCsv(fs.readFileSync(csvFile, 'utf8'));
  const metaByDir = new Map<string, { name: string | null; tags: string[] | null }>();
  const stats: EnrichStats = { missingMeta: 0, missingFiles: 0 };

  const out = fonts.map((font) => {
    const dir = path.dirname(font.filePath);
    if (!metaByDir.has(dir)) {
      const meta = readMetadata(repoDir, dir);
      if (!meta) stats.missingMeta++;
      metaByDir.set(dir, {
        name: readFamilyName(repoDir, dir),
        tags: meta ? classTagsFor(meta, googleTags.get(meta.name)) : null,
      });
    }
    const { name, tags } = metaByDir.get(dir)!;
    const tagged = tags ? withList(font, 'classTags', tags) : font;
    const next = name ? withGoogleFamily(tagged, name, catalog) : tagged;

    const file = path.join(repoDir, font.filePath);
    if (!fs.existsSync(file)) { stats.missingFiles++; return next; }
    return withList(next, 'colorFormats', detectColorFormats(fs.readFileSync(file)));
  });
  return { fonts: out, stats };
}

async function main() {
  const repoDir = path.resolve(process.cwd(), 'google-fonts');
  const dbFile = path.resolve(process.cwd(), 'google-fonts-db.json');
  if (!fs.existsSync(path.join(repoDir, 'tags/all/families.csv'))) {
    console.error(`Google Fonts repo not found at ${repoDir}`);
    console.error('Run: git clone --depth=1 https://github.com/google/fonts.git google-fonts/');
    process.exit(1);
  }
  const db = JSON.parse(fs.readFileSync(dbFile, 'utf8')) as FontDatabase;
  const sizeBefore = fs.statSync(dbFile).size;
  const { fonts, stats } = enrichFonts(db.fonts, repoDir, await fetchCatalog());
  db.fonts = fonts;
  fs.writeFileSync(dbFile, JSON.stringify(db));

  const withTags = fonts.filter((f) => f.classTags).length;
  const withColor = fonts.filter((f) => f.colorFormats);
  const mb = (n: number) => (n / (1024 * 1024)).toFixed(2);
  console.log(`Fonts: ${fonts.length}. With classTags: ${withTags}. Folders without METADATA.pb: ${stats.missingMeta}. Missing font files: ${stats.missingFiles}.`);
  console.log(`With a Google Fonts page: ${fonts.filter((f) => f.googleFamily).length}`);
  console.log(`With colorFormats: ${withColor.length} (${[...new Set(withColor.map((f) => f.familyName))].join(', ')})`);
  console.log(`DB size: ${mb(sizeBefore)} MB -> ${mb(fs.statSync(dbFile).size)} MB`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
