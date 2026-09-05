import { describe, it, expect } from 'vitest';
import { getYoutubeId } from '../src/lib/youtube';

describe('youtube.ts', () => {
  it('extracts ID from standard watch URL', () => {
    expect(getYoutubeId('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(getYoutubeId('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=30s')).toBe('dQw4w9WgXcQ');
  });

  it('extracts ID from youtu.be short URL', () => {
    expect(getYoutubeId('https://youtu.be/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(getYoutubeId('https://youtu.be/dQw4w9WgXcQ?t=15')).toBe('dQw4w9WgXcQ');
  });

  it('extracts ID from embed URL', () => {
    expect(getYoutubeId('https://www.youtube.com/embed/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
  });

  it('extracts ID from shorts URL', () => {
    expect(getYoutubeId('https://www.youtube.com/shorts/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
  });

  it('accepts raw 11-character video ID', () => {
    expect(getYoutubeId('dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
  });

  it('returns null for empty or invalid URL', () => {
    expect(getYoutubeId('')).toBeNull();
    expect(getYoutubeId(undefined)).toBeNull();
    expect(getYoutubeId('https://google.com')).toBeNull();
  });
});
