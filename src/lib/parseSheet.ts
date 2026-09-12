import { parseChord, isChordToken, type Chord } from './chords';

export type Pair = {
  chord: Chord | null;
  text: string;
  annotation?: string;
  /** Ornamen di kiri akor, mis. "(" atau "|" pada token "(E)" / "|C". */
  pre?: string;
  /** Ornamen di kanan akor, mis. ")" pada token "(E)". */
  post?: string;
};

export type Line = {
  type: 'pairs' | 'chords-only' | 'lyric' | 'empty';
  pairs: Pair[];
};

export type Section = {
  name: string;
  lines: Line[];
};

// Token non-akor yang boleh muncul di baris akor: penanda ulang (2x, x2, (4)),
// "no chord", dan simbol ritmis/garis birama (| || :| . ... / \ ___ - % ~).
const ANNOTATION_REGEX =
  /^(?:\(?\d+\s*x\)?|x\s*\d+|\(\d+\)|\d+\.|n\.?c\.?|[|/\\\-–—.:%~*_·•…]+)$/i;

/** Ornamen yang boleh menempel di kiri/kanan sebuah akor tanpa mengubah maknanya. */
const PRE_DECORATION = /^[(|[]+/;
const POST_DECORATION = /[)|\],]+$/;

export function isAnnotationToken(token: string): boolean {
  if (!token) return false;
  return ANNOTATION_REGEX.test(token.trim());
}

/**
 * Catatan permainan dalam kurung, mis. "(Organ)", "(Drum Fill)", "(Lower inversion)".
 * Bukan akor, tapi sah berada di baris akor dan tidak ikut ditranspose.
 */
function isParenNote(token: string): boolean {
  const trimmed = token.trim();
  if (!/^\(.*\)$/.test(trimmed)) return false;
  return !isChordToken(trimmed.slice(1, -1));
}

export type TokenKind = 'chord' | 'annotation' | 'unknown';

export type TokenInfo = {
  /** Teks token apa adanya, termasuk ornamen. */
  text: string;
  col: number;
  endCol: number;
  kind: TokenKind;
  chord: Chord | null;
  pre: string;
  post: string;
};

function parenBalance(text: string): number {
  let depth = 0;
  for (const ch of text) {
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
  }
  return depth;
}

/**
 * Pisah baris per spasi, lalu gabungkan kembali token-token yang membentuk satu
 * grup kurung, sehingga "(Lower inversion)" menjadi satu token, bukan dua.
 */
function splitTokens(line: string): { text: string; col: number }[] {
  const raw: { text: string; col: number }[] = [];
  const regex = /\S+/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(line)) !== null) {
    raw.push({ text: match[0], col: match.index });
  }

  const merged: { text: string; col: number }[] = [];
  let i = 0;
  while (i < raw.length) {
    let depth = parenBalance(raw[i].text);
    if (depth > 0) {
      let j = i;
      while (depth > 0 && j + 1 < raw.length) {
        j++;
        depth += parenBalance(raw[j].text);
      }
      if (depth === 0 && j > i) {
        const col = raw[i].col;
        const endCol = raw[j].col + raw[j].text.length;
        merged.push({ text: line.slice(col, endCol), col });
        i = j + 1;
        continue;
      }
    }
    merged.push(raw[i]);
    i++;
  }

  return merged;
}

export function classifyToken(text: string): {
  kind: TokenKind;
  chord: Chord | null;
  pre: string;
  post: string;
} {
  const direct = parseChord(text);
  if (direct) return { kind: 'chord', chord: direct, pre: '', post: '' };

  // Akor yang dibungkus ornamen: "(E)", "|C", "C|", "[Bb]".
  const pre = (text.match(PRE_DECORATION) ?? [''])[0];
  const post = (text.slice(pre.length).match(POST_DECORATION) ?? [''])[0];
  if (pre || post) {
    const core = text.slice(pre.length, text.length - post.length);
    const chord = core ? parseChord(core) : null;
    if (chord) return { kind: 'chord', chord, pre, post };
  }

  if (isAnnotationToken(text) || isParenNote(text)) {
    return { kind: 'annotation', chord: null, pre: '', post: '' };
  }

  return { kind: 'unknown', chord: null, pre: '', post: '' };
}

function extractTokens(line: string): TokenInfo[] {
  return splitTokens(line).map(({ text, col }) => {
    const { kind, chord, pre, post } = classifyToken(text);
    return { text, col, endCol: col + text.length, kind, chord, pre, post };
  });
}

export function isChordLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed) return false;
  if (/^\s*\[(.*?)\]\s*$/.test(trimmed)) return false;

  const tokens = extractTokens(line);
  if (tokens.length === 0) return false;

  let chordCount = 0;
  for (const tok of tokens) {
    if (tok.kind === 'chord') chordCount++;
    else if (tok.kind === 'unknown') return false;
  }

  return chordCount > 0;
}

function toPair(tok: TokenInfo, text: string): Pair {
  if (tok.kind === 'chord') {
    return { chord: tok.chord, text, pre: tok.pre, post: tok.post };
  }
  return { chord: null, text, annotation: tok.text };
}

function parsePairedLine(chordLine: string, lyricLine: string): Line {
  const tokens = extractTokens(chordLine);
  if (tokens.length === 0) {
    return {
      type: 'lyric',
      pairs: [{ chord: null, text: lyricLine }],
    };
  }

  const pairs: Pair[] = [];
  const firstCol = tokens[0].col;

  // Leading lyric before first chord
  if (firstCol > 0) {
    pairs.push({
      chord: null,
      text: lyricLine.slice(0, firstCol),
    });
  }

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    const nextCol = i + 1 < tokens.length ? tokens[i + 1].col : undefined;
    const lyricSlice = lyricLine.slice(tok.col, nextCol);

    pairs.push(toPair(tok, lyricSlice));
  }

  return {
    type: 'pairs',
    pairs,
  };
}

function parseChordsOnlyLine(chordLine: string): Line {
  const tokens = extractTokens(chordLine);
  const pairs: Pair[] = [];

  if (tokens.length === 0) {
    return {
      type: 'chords-only',
      pairs: [],
    };
  }

  // Leading spaces before first token
  if (tokens[0].col > 0) {
    pairs.push({
      chord: null,
      text: chordLine.slice(0, tokens[0].col),
    });
  }

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    const nextCol = i + 1 < tokens.length ? tokens[i + 1].col : chordLine.length;
    const spaceAfter = chordLine.slice(tok.endCol, nextCol);

    if (tok.kind === 'chord') {
      pairs.push({ chord: tok.chord, text: spaceAfter, pre: tok.pre, post: tok.post });
    } else {
      pairs.push({
        chord: null,
        text: tok.text + spaceAfter,
        annotation: tok.text,
      });
    }
  }

  return {
    type: 'chords-only',
    pairs,
  };
}

export function parseSheet(body: string): Section[] {
  const rawLines = body.replace(/\r\n/g, '\n').split('\n');
  const sections: Section[] = [];
  let currentSection: Section = { name: '', lines: [] };

  const sectionHeaderRegex = /^\s*\[(.*?)\]\s*$/;

  let i = 0;
  while (i < rawLines.length) {
    const line = rawLines[i];
    const trimmed = line.trim();

    // Check for Section Header
    const sectionMatch = line.match(sectionHeaderRegex);
    if (sectionMatch) {
      if (currentSection.name !== '' || currentSection.lines.length > 0) {
        while (
          currentSection.lines.length > 0 &&
          currentSection.lines[currentSection.lines.length - 1].type === 'empty'
        ) {
          currentSection.lines.pop();
        }
        if (currentSection.name !== '' || currentSection.lines.length > 0) {
          sections.push(currentSection);
        }
      }
      currentSection = { name: sectionMatch[1].trim(), lines: [] };
      i++;
      continue;
    }

    // Check for Blank Line
    if (trimmed === '') {
      if (
        currentSection.lines.length > 0 &&
        currentSection.lines[currentSection.lines.length - 1].type !== 'empty'
      ) {
        currentSection.lines.push({ type: 'empty', pairs: [] });
      }
      i++;
      continue;
    }

    // Check for Chord Line
    if (isChordLine(line)) {
      const nextLine = i + 1 < rawLines.length ? rawLines[i + 1] : null;
      const isNextLyric =
        nextLine !== null &&
        nextLine.trim() !== '' &&
        !sectionHeaderRegex.test(nextLine) &&
        !isChordLine(nextLine);

      if (isNextLyric) {
        currentSection.lines.push(parsePairedLine(line, nextLine));
        i += 2; // Consumed both chordLine and lyricLine
      } else {
        currentSection.lines.push(parseChordsOnlyLine(line));
        i++;
      }
    } else {
      // Standalone lyric line
      currentSection.lines.push({
        type: 'lyric',
        pairs: [{ chord: null, text: line }],
      });
      i++;
    }
  }

  if (currentSection.name !== '' || currentSection.lines.length > 0) {
    while (
      currentSection.lines.length > 0 &&
      currentSection.lines[currentSection.lines.length - 1].type === 'empty'
    ) {
      currentSection.lines.pop();
    }
    if (currentSection.name !== '' || currentSection.lines.length > 0) {
      sections.push(currentSection);
    }
  }

  return sections;
}
