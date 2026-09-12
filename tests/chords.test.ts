import { describe, it, expect } from 'vitest';
import {
  parseChord,
  isChordToken,
  transposeName,
  transposeKey,
  transposeChord,
} from '../src/lib/chords';

describe('chords.ts', () => {
  describe('isChordToken', () => {
    it('accepts valid basic chords', () => {
      expect(isChordToken('C')).toBe(true);
      expect(isChordToken('G')).toBe(true);
      expect(isChordToken('Am')).toBe(true);
      expect(isChordToken('F#')).toBe(true);
      expect(isChordToken('Bb')).toBe(true);
    });

    it('accepts chords with complex suffixes', () => {
      expect(isChordToken('Cmaj7')).toBe(true);
      expect(isChordToken('F#m7b5')).toBe(true);
      expect(isChordToken('Asus4')).toBe(true);
      expect(isChordToken('Bb13')).toBe(true);
      expect(isChordToken('C°')).toBe(true);
      expect(isChordToken('Cdim7')).toBe(true);
      expect(isChordToken('Caug')).toBe(true);
      expect(isChordToken('Dsus2')).toBe(true);
      expect(isChordToken('C2')).toBe(true);
      expect(isChordToken('G(add9)')).toBe(true);
    });

    it('accepts slash chords', () => {
      expect(isChordToken('D/F#')).toBe(true);
      expect(isChordToken('C/E')).toBe(true);
      expect(isChordToken('Am7/G')).toBe(true);
    });

    it('accepts capitalised suffix spellings found in real charts', () => {
      expect(isChordToken('BbMaj7')).toBe(true);
      expect(isChordToken('CMaj9')).toBe(true);
      expect(isChordToken('AMin7')).toBe(true);
      expect(isChordToken('GSus4')).toBe(true);
      expect(isChordToken('DAdd9')).toBe(true);
      expect(isChordToken('Em7-5')).toBe(true);
    });

    it('rejects non-chord tokens', () => {
      expect(isChordToken('Hello')).toBe(false);
      expect(isChordToken('Bad')).toBe(false);
      expect(isChordToken('Cab')).toBe(false);
      expect(isChordToken('the')).toBe(false);
      expect(isChordToken('x2')).toBe(false);
      expect(isChordToken('(2x)')).toBe(false);
      expect(isChordToken('|')).toBe(false);
      expect(isChordToken('/')).toBe(false);
      expect(isChordToken('-')).toBe(false);
      expect(isChordToken('%')).toBe(false);
      expect(isChordToken('')).toBe(false);
    });
  });

  describe('parseChord', () => {
    it('parses standard chords correctly', () => {
      const g = parseChord('G');
      expect(g).toEqual({ pc: 7, suffix: '', bassPc: null, raw: 'G' });

      const em = parseChord('Em');
      expect(em).toEqual({ pc: 4, suffix: 'm', bassPc: null, raw: 'Em' });

      const cmaj7 = parseChord('Cmaj7');
      expect(cmaj7).toEqual({ pc: 0, suffix: 'maj7', bassPc: null, raw: 'Cmaj7' });
    });

    it('parses slash chords correctly', () => {
      const dOverFSharp = parseChord('D/F#');
      expect(dOverFSharp).toEqual({ pc: 2, suffix: '', bassPc: 6, raw: 'D/F#' });
    });

    it('returns null for invalid chord strings', () => {
      expect(parseChord('Hello')).toBeNull();
      expect(parseChord('')).toBeNull();
    });
  });

  describe('transposeKey', () => {
    it('transposes major keys accurately', () => {
      expect(transposeKey('G', 2)).toBe('A');
      expect(transposeKey('A', 1)).toBe('Bb');
      expect(transposeKey('B', 1)).toBe('C');
      expect(transposeKey('C', -1)).toBe('B');
      expect(transposeKey('D', 2)).toBe('E');
      expect(transposeKey('E', 1)).toBe('F');
    });

    it('transposes minor keys accurately', () => {
      expect(transposeKey('Am', 2)).toBe('Bm');
      expect(transposeKey('Em', 2)).toBe('F#m');
      expect(transposeKey('Dm', -2)).toBe('Cm');
      expect(transposeKey('Am', 1)).toBe('Bbm');
    });
  });

  describe('transposeChord & transposeName (enharmonics)', () => {
    it('transposes note names according to enharmonic key rules', () => {
      expect(transposeName(6, 'D')).toBe('F#');
      expect(transposeName(6, 'F')).toBe('Gb');
      expect(transposeName(10, 'F')).toBe('Bb');
      expect(transposeName(10, 'D')).toBe('A#');
    });

    it('handles G +2 in key A -> A; Em +2 -> F#m (not Gbm)', () => {
      const targetKey = transposeKey('G', 2);
      expect(targetKey).toBe('A');
      expect(transposeChord('G', 2, targetKey)).toBe('A');
      expect(transposeChord('Em', 2, targetKey)).toBe('F#m');
    });

    it('handles A +1 with target key Bb -> Bb (not A#)', () => {
      const targetKey = transposeKey('A', 1);
      expect(targetKey).toBe('Bb');
      expect(transposeChord('A', 1, targetKey)).toBe('Bb');
    });

    it('wraps octave correctly: B +1 -> C; C -1 -> B', () => {
      expect(transposeChord('B', 1, 'C')).toBe('C');
      expect(transposeChord('C', -1, 'B')).toBe('B');
    });

    it('handles slash chords: D/F# +2 in key E -> E/G#', () => {
      const targetKey = 'E';
      expect(transposeChord('D/F#', 2, targetKey)).toBe('E/G#');
    });

    it('preserves capitalised suffixes', () => {
      expect(transposeChord('BbMaj7', 2, 'C')).toBe('CMaj7');
      expect(transposeChord('Em7-5', 1, 'F')).toBe('Fm7-5');
    });

    it('preserves complex suffixes: Cmaj7, F#m7b5, Asus4, Bb13, C°', () => {
      expect(transposeChord('Cmaj7', 2, 'D')).toBe('Dmaj7');
      expect(transposeChord('F#m7b5', 1, 'G')).toBe('Gm7b5');
      expect(transposeChord('Asus4', 2, 'B')).toBe('Bsus4');
      expect(transposeChord('Bb13', 2, 'C')).toBe('C13');
      expect(transposeChord('C°', 2, 'D')).toBe('D°');
    });
  });
});
