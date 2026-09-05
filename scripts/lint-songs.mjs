import fs from 'fs';
import path from 'path';

const SONGS_DIR = path.resolve('src/content/songs');
const NOTE_REGEX = /^[A-G](#|b)?(m|min)?$/;

const STANDARD_SECTIONS = new Set([
  'intro',
  'verse',
  'verse 1',
  'verse 2',
  'verse 3',
  'verse 4',
  'verse 5',
  'verse i',
  'verse ii',
  'verse iii',
  'verse iv',
  'chorus',
  'chorus 1',
  'chorus 2',
  'pre-chorus',
  'pre-chorus 1',
  'pre-chorus 2',
  'pre chorus',
  'pre chorus 1',
  'pre chorus 2',
  'bridge',
  'bridge 1',
  'bridge 2',
  'outro',
  'outro/solo',
  'interlude',
  'reff',
  'refrain',
  'ending',
  'tag',
  'hook',
  'solo',
  'solo guitar',
  'guitar solo',
  'instrumental',
  'instrumental break',
  'piano run/single notes',
  'organ and piano',
]);

const AMBIGUOUS_WORDS = new Set(['a', 'am', 'be', 'do', 'in', 'is', 'it', 'me', 'to', 'so']);

function parseFrontmatter(content) {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!match) return { frontmatter: null, body: content };

  const rawYaml = match[1];
  const body = match[2];
  const fields = {};

  rawYaml.split('\n').forEach((line) => {
    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) return;
    const key = line.slice(0, colonIdx).trim();
    let val = line.slice(colonIdx + 1).trim();

    // Strip quotes
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    fields[key] = val;
  });

  return { frontmatter: fields, body };
}

let errorCount = 0;
let warningCount = 0;

if (!fs.existsSync(SONGS_DIR)) {
  console.error(`Direktori lagu tidak ditemukan: ${SONGS_DIR}`);
  process.exit(1);
}

const files = fs.readdirSync(SONGS_DIR).filter((f) => f.endsWith('.md') && !f.startsWith('_'));
const seenSlugs = new Set();

console.log(`\n🔍 Memeriksa ${files.length} file lagu...\n`);

for (const file of files) {
  const filePath = path.join(SONGS_DIR, file);
  const slug = file.replace(/\.md$/, '');
  const content = fs.readFileSync(filePath, 'utf-8');

  // Check duplicate slugs
  if (seenSlugs.has(slug)) {
    console.error(`❌ [ERROR] ${file}: Slug duplikat: "${slug}"`);
    errorCount++;
  }
  seenSlugs.add(slug);

  const { frontmatter, body } = parseFrontmatter(content);

  // Validate Frontmatter
  if (!frontmatter) {
    console.error(`❌ [ERROR] ${file}: Frontmatter YAML tidak ditemukan atau tidak valid`);
    errorCount++;
    continue;
  }

  if (!frontmatter.title) {
    console.error(`❌ [ERROR] ${file}: "title" wajib diisi`);
    errorCount++;
  }

  if (!frontmatter.artist) {
    console.error(`❌ [ERROR] ${file}: "artist" wajib diisi`);
    errorCount++;
  }

  if (!frontmatter.key) {
    console.error(`❌ [ERROR] ${file}: "key" wajib diisi`);
    errorCount++;
  } else if (!NOTE_REGEX.test(frontmatter.key)) {
    console.error(
      `❌ [ERROR] ${file}: "key" tidak valid: "${frontmatter.key}" (harus berupa nada, mis. "G" atau "F#m")`
    );
    errorCount++;
  }

  if (frontmatter.capo !== undefined) {
    const capoNum = Number(frontmatter.capo);
    if (isNaN(capoNum) || capoNum < 0 || capoNum > 12) {
      console.error(`❌ [ERROR] ${file}: "capo" harus bernilai antara 0 dan 12`);
      errorCount++;
    }
  }

  // Lint Body
  const lines = body.replace(/\r\n/g, '\n').split('\n');

  lines.forEach((line, idx) => {
    const lineNum = idx + 1;
    const trimmed = line.trim();

    // Check Section Headers
    const secMatch = trimmed.match(/^\[(.*?)\]$/);
    if (secMatch) {
      const secName = secMatch[1].trim().toLowerCase();
      if (!STANDARD_SECTIONS.has(secName)) {
        console.warn(
          `⚠️  [WARN] ${file}:${lineNum}: Nama section tidak baku: "[${secMatch[1]}]"`
        );
        warningCount++;
      }
      return;
    }

    // Check ambiguous single-word lines
    if (trimmed && !trimmed.includes(' ')) {
      if (AMBIGUOUS_WORDS.has(trimmed.toLowerCase())) {
        console.warn(
          `⚠️  [WARN] ${file}:${lineNum}: Baris satu kata ambigu (mungkin lirik): "${trimmed}"`
        );
        warningCount++;
      }
    }
  });
}

console.log(`\n📋 Hasil pemeriksaan:`);
console.log(`   ${files.length} file diperiksa`);
console.log(`   ${errorCount} error`);
console.log(`   ${warningCount} peringatan\n`);

if (errorCount > 0) {
  console.error(`❌ Lint gagal: perbaiki ${errorCount} error sebelum build.\n`);
  process.exit(1);
} else {
  console.log(`✓ Semua pemeriksaan lulus.\n`);
  process.exit(0);
}
