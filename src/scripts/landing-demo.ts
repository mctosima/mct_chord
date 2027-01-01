import { transposeChord, transposeKey } from '../lib/chords';

const sheet = document.getElementById('chord-sheet');
const label = document.getElementById('demo-key');
const reset = document.getElementById('demo-reset') as HTMLButtonElement | null;

if (sheet && label && reset) {
  const originalKey = sheet.dataset.originalKey || 'C';
  const chords = Array.from(sheet.querySelectorAll<HTMLElement>('.chord'));
  let offset = 0;

  const apply = (next: number) => {
    offset = next % 12;
    const key = transposeKey(originalKey, offset);
    label.textContent = key;
    reset.disabled = offset === 0;
    chords.forEach((el) => {
      const raw = el.dataset.raw || '';
      el.textContent = offset === 0 ? raw : transposeChord(raw, offset, key);
    });
  };

  document.getElementById('demo-down')?.addEventListener('click', () => apply(offset - 1));
  document.getElementById('demo-up')?.addEventListener('click', () => apply(offset + 1));
  reset.addEventListener('click', () => {
    apply(0);
    document.getElementById('demo-up')?.focus();
  });
}
