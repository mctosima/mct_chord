import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { classifyToken, isChordLine } from '../src/lib/parseSheet';
import { isChordToken, transposeChord, transposeKey } from '../src/lib/chords';

const SONGS_DIR = path.resolve('src/content/songs');

function songFiles(): string[] {
  return fs.readdirSync(SONGS_DIR).filter((f) => f.endsWith('.md'));
}

function splitFrontmatter(raw: string): { key: string; body: string; offset: number } {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!match) return { key: 'C', body: raw, offset: 0 };
  const key = (match[1].match(/^key:\s*"?([^"\n]+?)"?\s*$/m) ?? [])[1] ?? 'C';
  const body = match[2];
  return { key, body, offset: raw.slice(0, raw.length - body.length).split('\n').length - 1 };
}

describe('song sheets', () => {
  /**
   * Satu token yang tidak dikenali membuat seluruh baris jatuh jadi lirik,
   * sehingga akor di baris itu diam saja ketika lagu ditranspose. Bungkus
   * catatan permainan dengan tanda kurung, mis. "(Drum Fill)".
   */
  it('has no unrecognised token on a chord line', () => {
    const offenders: string[] = [];

    for (const file of songFiles()) {
      const { body, offset } = splitFrontmatter(fs.readFileSync(path.join(SONGS_DIR, file), 'utf-8'));

      body.split('\n').forEach((line, index) => {
        const trimmed = line.trim();
        if (!trimmed || /^\[.*\]$/.test(trimmed) || isChordLine(line)) return;

        const tokens = trimmed.split(/\s+/);
        const chordish = tokens.filter((t) => isChordToken(t) || classifyToken(t).kind === 'chord');
        if (chordish.length < 2 || chordish.length / tokens.length < 0.4) return;

        const unknown = tokens.filter((t) => classifyToken(t).kind === 'unknown');
        offenders.push(`${file}:${index + 1 + offset} → ${JSON.stringify(unknown)} pada: ${line.trim()}`);
      });
    }

    expect(offenders).toEqual([]);
  });

  /** Setiap akor harus tetap akor yang sah di ke-12 nada dasar. */
  it('stays parseable at every transpose offset', () => {
    const offenders: string[] = [];

    for (const file of songFiles()) {
      const { key, body } = splitFrontmatter(fs.readFileSync(path.join(SONGS_DIR, file), 'utf-8'));

      for (const line of body.split('\n')) {
        if (!isChordLine(line)) continue;

        for (const token of line.trim().split(/\s+/)) {
          const { kind, chord } = classifyToken(token);
          if (kind !== 'chord' || !chord) continue;

          for (let semitones = -11; semitones <= 11; semitones++) {
            const targetKey = transposeKey(key, semitones);
            const transposed = transposeChord(chord, semitones, targetKey);
            if (!isChordToken(transposed)) {
              offenders.push(`${file}: "${chord.raw}" ${semitones >= 0 ? '+' : ''}${semitones} → "${transposed}"`);
            }
          }
        }
      }
    }

    expect(offenders).toEqual([]);
  });
});
