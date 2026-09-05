import { parseChord, isChordToken, type Chord } from './chords';

export type Pair = {
  chord: Chord | null;
  text: string;
  annotation?: string;
};

export type Line = {
  type: 'pairs' | 'chords-only' | 'lyric' | 'empty';
  pairs: Pair[];
};

export type Section = {
  name: string;
  lines: Line[];
};

const ANNOTATION_REGEX =
  /^(\(?[0-9]+x\)?|[0-9]+x|x[0-9]+|\||\/|-|%|\.\.\.|\([0-9]+\)|[0-9]+\.|n\.?c\.?|\(repeat\))$/i;

export function isAnnotationToken(token: string): boolean {
  if (!token) return false;
  return ANNOTATION_REGEX.test(token.trim());
}

export function isChordLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed) return false;
  if (/^\s*\[(.*?)\]\s*$/.test(trimmed)) return false;

  const tokens = trimmed.split(/\s+/);
  let chordCount = 0;

  for (const tok of tokens) {
    if (isChordToken(tok)) {
      chordCount++;
    } else if (!isAnnotationToken(tok)) {
      return false;
    }
  }

  return chordCount > 0;
}

type TokenInfo = {
  text: string;
  col: number;
  endCol: number;
  chord: Chord | null;
  isAnnotation: boolean;
};

function extractTokens(line: string): TokenInfo[] {
  const tokens: TokenInfo[] = [];
  const regex = /\S+/g;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(line)) !== null) {
    const text = match[0];
    const col = match.index;
    const endCol = col + text.length;
    const chord = parseChord(text);
    const isAnnotation = isAnnotationToken(text);
    tokens.push({ text, col, endCol, chord, isAnnotation });
  }

  return tokens;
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

    pairs.push({
      chord: tok.chord,
      text: lyricSlice,
      annotation: tok.isAnnotation ? tok.text : undefined,
    });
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

    if (tok.chord) {
      pairs.push({
        chord: tok.chord,
        text: spaceAfter,
      });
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
