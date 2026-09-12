import { describe, it, expect } from 'vitest';
import { parseSheet, isChordLine } from '../src/lib/parseSheet';

describe('parseSheet.ts', () => {
  describe('isChordLine', () => {
    it('detects valid chord lines', () => {
      expect(isChordLine('G  D  Em  C')).toBe(true);
      expect(isChordLine('G              D')).toBe(true);
      expect(isChordLine('G  D  Em  C  (2x)')).toBe(true);
      expect(isChordLine('D/F#   G   A   Bm')).toBe(true);
      expect(isChordLine('G | D | Em | C')).toBe(true);
    });

    it('accepts beat dots, bar lines and glued bar lines', () => {
      expect(isChordLine('Ab . Fm .  | Db . . Ab/C | Bbm . Eb . | Absus4 . . . |')).toBe(true);
      expect(isChordLine('Ab . Fm .  | Db . Eb . | Ab . . . |C')).toBe(true);
      expect(isChordLine('D     A/D    G    Em   /________')).toBe(true);
    });

    it('accepts parenthesised chords and performance notes', () => {
      expect(isChordLine('(E)    B')).toBe(true);
      expect(isChordLine('G         A     (Organ)  D     C/D')).toBe(true);
      expect(isChordLine('D                      D (Lower inversion)')).toBe(true);
      expect(isChordLine('Db  C   Fm    Bbm   Eb  (Drum Fill)  Eb Cm')).toBe(true);
    });

    it('accepts capitalised suffixes', () => {
      expect(isChordLine('BbMaj7        Dm7')).toBe(true);
    });

    it('rejects mixed chord+word lines', () => {
      expect(isChordLine('Hello G D')).toBe(false);
      expect(isChordLine('G and D')).toBe(false);
      expect(isChordLine('How I long to breathe the air')).toBe(false);
      expect(isChordLine('Baris lirik pertama')).toBe(false);
      expect(isChordLine('[Verse 1]')).toBe(false);
      expect(isChordLine('')).toBe(false);
      expect(isChordLine('| (2x)')).toBe(false); // Only annotations, no chords
      expect(isChordLine('. . . |')).toBe(false); // Only beat markers, no chords
      expect(isChordLine('D     A/D    G    Em   Play the same as before')).toBe(false);
      expect(isChordLine('Hey Jude (na na na)')).toBe(false);
    });
  });

  describe('chord decorations', () => {
    it('keeps decorations out of the chord but remembers them', () => {
      const sections = parseSheet('[Outro]\n(E)    B\n');
      const pairs = sections[0].lines[0].pairs.filter((p) => p.chord);
      expect(pairs[0].chord?.raw).toBe('E');
      expect(pairs[0].pre).toBe('(');
      expect(pairs[0].post).toBe(')');
      expect(pairs[1].chord?.raw).toBe('B');
      expect(pairs[1].pre).toBe('');
    });

    it('treats a multi-word parenthesised note as a single annotation', () => {
      const sections = parseSheet('[Verse]\nD                      D (Lower inversion)\nSafe in the light\n');
      const line = sections[0].lines[0];
      expect(line.type).toBe('pairs');
      const annotations = line.pairs.filter((p) => p.annotation).map((p) => p.annotation);
      expect(annotations).toEqual(['(Lower inversion)']);
      expect(line.pairs.filter((p) => p.chord).length).toBe(2);
    });

    it('binds every chord of a dotted bar-line intro', () => {
      const sections = parseSheet('[Intro]\nAb . Fm .  | Db . . Ab/C |\n');
      const chords = sections[0].lines[0].pairs.filter((p) => p.chord).map((p) => p.chord?.raw);
      expect(chords).toEqual(['Ab', 'Fm', 'Db', 'Ab/C']);
    });
  });

  describe('parseSheet', () => {
    it('parses sections and lines correctly', () => {
      const sheet = `
[Intro]
G  D  Em  C

[Verse 1]
G              D
How I long to breathe the air
     Em            C
Of Heaven, where the angels
`;
      const sections = parseSheet(sheet);
      expect(sections.length).toBe(2);

      expect(sections[0].name).toBe('Intro');
      expect(sections[0].lines.length).toBe(1);
      expect(sections[0].lines[0].type).toBe('chords-only');

      expect(sections[1].name).toBe('Verse 1');
      expect(sections[1].lines.length).toBe(2);
      expect(sections[1].lines[0].type).toBe('pairs');
      expect(sections[1].lines[1].type).toBe('pairs');
    });

    it('pairs chords and lyrics with exact alignment', () => {
      const sheet = `
[Verse]
G             D
How I long to breathe the air
`;
      const sections = parseSheet(sheet);
      const line = sections[0].lines[0];
      expect(line.type).toBe('pairs');
      expect(line.pairs.length).toBe(2);

      // Pair 1: Chord G at col 0, lyric "How I long to "
      expect(line.pairs[0].chord?.raw).toBe('G');
      expect(line.pairs[0].text).toBe('How I long to ');

      // Pair 2: Chord D at col 14, lyric "breathe the air"
      expect(line.pairs[1].chord?.raw).toBe('D');
      expect(line.pairs[1].text).toBe('breathe the air');
    });

    it('handles lyrics before the first chord', () => {
      const sheet = `
[Verse]
              F
You are here, moving in our midst
`;
      const sections = parseSheet(sheet);
      const line = sections[0].lines[0];
      expect(line.type).toBe('pairs');
      expect(line.pairs.length).toBe(2);

      // Pair 1: null chord, leading lyric (col 0 to 14)
      expect(line.pairs[0].chord).toBeNull();
      expect(line.pairs[0].text).toBe('You are here, ');

      // Pair 2: Chord F
      expect(line.pairs[1].chord?.raw).toBe('F');
      expect(line.pairs[1].text).toBe('moving in our midst');
    });

    it('does not drop chords when chord col > lyric length', () => {
      const sheet = `
[Verse]
G              D
How I
`;
      const sections = parseSheet(sheet);
      const line = sections[0].lines[0];
      expect(line.type).toBe('pairs');
      expect(line.pairs.length).toBe(2);

      expect(line.pairs[0].chord?.raw).toBe('G');
      expect(line.pairs[0].text).toBe('How I');

      expect(line.pairs[1].chord?.raw).toBe('D');
      expect(line.pairs[1].text).toBe('');
    });

    it('handles chords-only intro lines correctly', () => {
      const sheet = `
[Intro]
G  D  Em  C
`;
      const sections = parseSheet(sheet);
      expect(sections[0].lines[0].type).toBe('chords-only');
      const pairs = sections[0].lines[0].pairs;
      const chords = pairs.filter((p) => p.chord !== null).map((p) => p.chord?.raw);
      expect(chords).toEqual(['G', 'D', 'Em', 'C']);
    });
  });
});
