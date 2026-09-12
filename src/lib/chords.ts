export type Chord = {
  pc: number; // pitch class root, 0–11
  suffix: string; // "m7", "sus4", "maj7", ""
  bassPc: number | null;
  raw: string;
};

// Root notes to pitch class (0-11)
const ROOT_TO_PC: Record<string, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};

// Accidental semitone offsets
const ACCIDENTAL_OFFSETS: Record<string, number> = {
  '': 0,
  '#': 1,
  '##': 2,
  'b': -1,
  'bb': -2,
};

// Enharmonic tables
export const SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

export const FLAT_KEYS = new Set([
  'F',
  'Bb',
  'Eb',
  'Ab',
  'Db',
  'Gb',
  'Cb',
  'Dm',
  'Gm',
  'Cm',
  'Fm',
  'Bbm',
  'Ebm',
  'Abm',
]);

// Standard names for each pitch class when used as a Major key
const MAJOR_KEY_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

// Standard names for each pitch class when used as a Minor key
const MINOR_KEY_NAMES = [
  'Cm',
  'C#m',
  'Dm',
  'Ebm',
  'Em',
  'Fm',
  'F#m',
  'Gm',
  'G#m',
  'Am',
  'Bbm',
  'Bm',
];

// Suffix vocabulary. Word-forms are listed before the single-letter forms so the
// alternation prefers "Maj" over "M", and both letter cases are accepted because
// charts in the wild mix "Cmaj7" and "CMaj7".
export const CHORD_REGEX =
  /^([A-G])(#{1,2}|b{1,2})?((?:maj|Maj|min|Min|dim|Dim|aug|Aug|sus|Sus|add|Add|alt|m|M|°|ø|Δ|\+|-|\d|[#b]\d|\(|\))*)(?:\/([A-G])(#{1,2}|b{1,2})?)?$/;

export function noteToPc(root: string, accidental: string = ''): number {
  const base = ROOT_TO_PC[root.toUpperCase()];
  if (base === undefined) return 0;
  const offset = ACCIDENTAL_OFFSETS[accidental] ?? 0;
  return (((base + offset) % 12) + 12) % 12;
}

export function isChordToken(token: string): boolean {
  if (!token || typeof token !== 'string') return false;
  return CHORD_REGEX.test(token.trim());
}

export function parseChord(token: string): Chord | null {
  const trimmed = token.trim();
  const match = trimmed.match(CHORD_REGEX);
  if (!match) return null;

  const [, root, accidental = '', suffix = '', bassRoot, bassAccidental = ''] = match;

  const pc = noteToPc(root, accidental);
  const bassPc = bassRoot ? noteToPc(bassRoot, bassAccidental) : null;

  return {
    pc,
    suffix,
    bassPc,
    raw: trimmed,
  };
}

export function transposeName(pc: number, targetKey: string): string {
  const normPc = ((pc % 12) + 12) % 12;
  const normalizedKey = targetKey.replace(/min$/, 'm').trim();
  const useFlat = FLAT_KEYS.has(normalizedKey);
  return useFlat ? FLAT[normPc] : SHARP[normPc];
}

export function transposeKey(key: string, semitones: number): string {
  const trimmed = key.trim();
  const match = trimmed.match(/^([A-G])(#{1,2}|b{1,2})?(m|min)?$/);
  if (!match) return key;

  const [, root, accidental = '', minor = ''] = match;
  const pc = noteToPc(root, accidental);
  const targetPc = (((pc + semitones) % 12) + 12) % 12;

  const isMinor = minor === 'm' || minor === 'min';
  return isMinor ? MINOR_KEY_NAMES[targetPc] : MAJOR_KEY_NAMES[targetPc];
}

export function transposeChord(
  chordOrToken: Chord | string,
  semitones: number,
  targetKey: string
): string {
  const chord = typeof chordOrToken === 'string' ? parseChord(chordOrToken) : chordOrToken;
  if (!chord) return typeof chordOrToken === 'string' ? chordOrToken : '';

  const newRoot = transposeName(chord.pc + semitones, targetKey);
  if (chord.bassPc !== null) {
    const newBass = transposeName(chord.bassPc + semitones, targetKey);
    return `${newRoot}${chord.suffix}/${newBass}`;
  }
  return `${newRoot}${chord.suffix}`;
}
