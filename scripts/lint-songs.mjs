import fs from 'fs';
import path from 'path';

const SONGS_DIR = path.resolve('src/content/songs');
const NOTE_REGEX = /^[A-G](#|b)?(m|min)?$/;

// Cerminan src/lib/chords.ts dan src/lib/parseSheet.ts. Lint berjalan di Node
// polos tanpa bundler, jadi aturannya disalin di sini; tests/songs.test.ts
// memeriksa hal yang sama memakai parser aslinya.
const CHORD_REGEX =
  /^([A-G])(#{1,2}|b{1,2})?((?:maj|Maj|min|Min|dim|Dim|aug|Aug|sus|Sus|add|Add|alt|m|M|°|ø|Δ|\+|-|\d|[#b]\d|\(|\))*)(?:\/([A-G])(#{1,2}|b{1,2})?)?$/;
const ANNOTATION_REGEX =
  /^(?:\(?\d+\s*x\)?|x\s*\d+|\(\d+\)|\d+\.|n\.?c\.?|[|/\\\-–—.:%~*_·•…]+)$/i;

function isChordToken(token) {
  if (!token) return false;
  if (CHORD_REGEX.test(token)) return true;
  const core = token.replace(/^[(|[]+/, '').replace(/[)|\],]+$/, '');
  return core !== token && core !== '' && CHORD_REGEX.test(core);
}

/** Gabungkan token yang membentuk satu grup kurung: "(Lower inversion)". */
function splitTokens(line) {
  const raw = line.trim().split(/\s+/).filter(Boolean);
  const merged = [];
  let i = 0;

  while (i < raw.length) {
    let depth = 0;
    for (const ch of raw[i]) {
      if (ch === '(') depth++;
      else if (ch === ')') depth--;
    }

    if (depth > 0) {
      let j = i;
      while (depth > 0 && j + 1 < raw.length) {
        j++;
        for (const ch of raw[j]) {
          if (ch === '(') depth++;
          else if (ch === ')') depth--;
        }
      }
      if (depth === 0 && j > i) {
        merged.push(raw.slice(i, j + 1).join(' '));
        i = j + 1;
        continue;
      }
    }

    merged.push(raw[i]);
    i++;
  }

  return merged;
}

function isNonChordToken(token) {
  if (ANNOTATION_REGEX.test(token)) return true;
  // Catatan permainan dalam kurung, mis. "(Organ)" atau "(Drum Fill)".
  return /^\(.*\)$/.test(token) && !isChordToken(token.slice(1, -1));
}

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

    // Baris yang jelas berisi akor tapi tercampur token asing. Satu token asing
    // membuat seluruh baris dibaca sebagai lirik, sehingga akornya tidak ikut
    // ditranspose. Bungkus catatan permainan dengan kurung, mis. "(Drum Fill)".
    if (trimmed) {
      const tokens = splitTokens(trimmed);
      const chordTokens = tokens.filter(isChordToken);
      const strayTokens = tokens.filter((t) => !isChordToken(t) && !isNonChordToken(t));

      if (chordTokens.length >= 2 && chordTokens.length / tokens.length >= 0.4 && strayTokens.length > 0) {
        console.error(
          `❌ [ERROR] ${file}:${lineNum}: Baris akor memuat token tak dikenal ${JSON.stringify(
            strayTokens
          )} — akor di baris ini tidak akan ikut transpose`
        );
        errorCount++;
        return;
      }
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
