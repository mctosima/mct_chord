import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { pagesAddress } from '../src/lib/site';

describe('pagesAddress', () => {
  it('uses the repository name as base path', () => {
    expect(pagesAddress('Budi/chord-budi')).toEqual({
      site: 'https://budi.github.io',
      base: '/chord-budi',
    });
  });

  it('serves a user site from the root', () => {
    expect(pagesAddress('Budi/budi.github.io').base).toBe('/');
  });
});

describe('install prompt', () => {
  it('is the same in the README and on the landing page', () => {
    const prompt = fs.readFileSync('src/content/install-prompt.txt', 'utf-8').trim();
    expect(fs.readFileSync('README.md', 'utf-8')).toContain(prompt);
  });
});
