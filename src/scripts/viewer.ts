import { transposeKey, transposeName } from '../lib/chords';
import { exportPdf, type PdfSongMeta } from './export-pdf';

document.addEventListener('DOMContentLoaded', () => {
  const sheetEl = document.getElementById('chord-sheet');
  if (!sheetEl) return;

  const originalKey = sheetEl.dataset.originalKey || 'C';
  const songTitle = sheetEl.dataset.title || '';
  const songArtist = sheetEl.dataset.artist || '';
  const songCapo = parseInt(sheetEl.dataset.capo || '0', 10);
  const songTempo = sheetEl.dataset.tempo ? parseInt(sheetEl.dataset.tempo, 10) : undefined;
  const songTime = sheetEl.dataset.time || undefined;
  const songSlug = sheetEl.dataset.slug || 'song';

  let currentOffset = 0;
  let fontSize = 16;
  let isScrolling = false;
  let scrollSpeed = 3;
  let scrollAnimId: number | null = null;
  let scrollAccumulator = 0;
  let wakeLock: any = null;

  // --- TRANSPOSE LOGIC ---
  const labelEl = document.getElementById('transpose-label');
  const btnDown = document.getElementById('btn-transpose-down');
  const btnUp = document.getElementById('btn-transpose-up');
  const btnReset = document.getElementById('btn-transpose-reset');

  function applyTranspose(offset: number) {
    // Clamp offset to -11..11
    if (offset > 11) offset = -11;
    if (offset < -11) offset = 11;
    currentOffset = offset;

    const targetKey = transposeKey(originalKey, currentOffset);

    if (labelEl) {
      if (currentOffset === 0) {
        labelEl.textContent = originalKey;
      } else {
        const sign = currentOffset > 0 ? `+${currentOffset}` : `${currentOffset}`;
        labelEl.textContent = `${originalKey} → ${targetKey} (${sign})`;
      }
    }

    // Update chord text in DOM
    const chordEls = sheetEl?.querySelectorAll<HTMLElement>('.chord') ?? [];
    chordEls.forEach((el) => {
      const pcStr = el.dataset.pc;
      if (pcStr === undefined || pcStr === '') return;

      // Pada offset 0, tampilkan ejaan asli dari markdown supaya chart tidak
      // berubah sendiri (mis. "Bb" jadi "A#") hanya karena halaman dimuat.
      if (currentOffset === 0 && el.dataset.raw) {
        el.textContent = el.dataset.raw;
        return;
      }

      const pc = parseInt(pcStr, 10);
      const suffix = el.dataset.suffix || '';
      const bassPcStr = el.dataset.bassPc;
      const pre = el.dataset.pre || '';
      const post = el.dataset.post || '';

      const newRoot = transposeName(pc + currentOffset, targetKey);
      let newChord = `${newRoot}${suffix}`;
      if (bassPcStr !== undefined && bassPcStr !== '') {
        const bassPc = parseInt(bassPcStr, 10);
        const newBass = transposeName(bassPc + currentOffset, targetKey);
        newChord += `/${newBass}`;
      }
      el.textContent = `${pre}${newChord}${post}`;
    });

    // Sync to URL query param
    const url = new URL(window.location.href);
    if (currentOffset === 0) {
      url.searchParams.delete('t');
    } else {
      url.searchParams.set('t', currentOffset.toString());
    }
    history.replaceState(null, '', url.toString());

    // Update data attribute for PDF exporter
    if (sheetEl) {
      sheetEl.dataset.currentKey = targetKey;
      sheetEl.dataset.currentOffset = currentOffset.toString();
    }
  }

  // Read initial ?t= from URL
  const urlParams = new URLSearchParams(window.location.search);
  const initialT = parseInt(urlParams.get('t') || '0', 10);
  if (!isNaN(initialT) && initialT !== 0) {
    applyTranspose(initialT);
  } else {
    applyTranspose(0);
  }

  btnDown?.addEventListener('click', () => applyTranspose(currentOffset - 1));
  btnUp?.addEventListener('click', () => applyTranspose(currentOffset + 1));
  btnReset?.addEventListener('click', () => applyTranspose(0));

  // --- FONT SIZE LOGIC ---
  const btnFontDown = document.getElementById('btn-font-down');
  const btnFontUp = document.getElementById('btn-font-up');
  const fontIndicator = document.getElementById('font-size-indicator');

  function applyFontSize(size: number) {
    const clamped = Math.max(12, Math.min(28, size));
    fontSize = clamped;
    document.documentElement.style.setProperty('--sheet-font-size', `${clamped}px`);
    localStorage.setItem('mct-font-size', clamped.toString());
    if (fontIndicator) {
      fontIndicator.textContent = `${clamped}px`;
    }
  }

  const savedFont = parseInt(localStorage.getItem('mct-font-size') || '16', 10);
  if (!isNaN(savedFont)) {
    applyFontSize(savedFont);
  }

  btnFontDown?.addEventListener('click', () => applyFontSize(fontSize - 2));
  btnFontUp?.addEventListener('click', () => applyFontSize(fontSize + 2));

  // --- AUTO-SCROLL LOGIC ---
  const btnScrollToggle = document.getElementById('btn-scroll-toggle');
  const scrollText = document.getElementById('scroll-text');
  const scrollSlider = document.getElementById('scroll-speed-slider') as HTMLInputElement | null;
  const speedLabel = document.getElementById('scroll-speed-label');

  const savedSpeed = parseInt(localStorage.getItem('mct-scroll-speed') || '3', 10);
  if (!isNaN(savedSpeed) && savedSpeed >= 1 && savedSpeed <= 10) {
    scrollSpeed = savedSpeed;
    if (scrollSlider) scrollSlider.value = scrollSpeed.toString();
    if (speedLabel) speedLabel.textContent = `${scrollSpeed}x`;
  }

  scrollSlider?.addEventListener('input', () => {
    scrollSpeed = parseInt(scrollSlider.value, 10);
    localStorage.setItem('mct-scroll-speed', scrollSpeed.toString());
    if (speedLabel) speedLabel.textContent = `${scrollSpeed}x`;
  });

  function updateScrollUI() {
    if (isScrolling) {
      btnScrollToggle?.classList.add('is-active');
      if (scrollText) scrollText.textContent = 'Jeda';
    } else {
      btnScrollToggle?.classList.remove('is-active');
      if (scrollText) scrollText.textContent = 'Gulir';
    }
  }

  async function startScroll() {
    isScrolling = true;
    updateScrollUI();

    try {
      if ('wakeLock' in navigator) {
        wakeLock = await (navigator as any).wakeLock.request('screen');
      }
    } catch (e) {
      // Ignore wake lock error
    }

    let lastTime = performance.now();

    function step(now: number) {
      if (!isScrolling) return;
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      // Speed scale: 1 -> ~15px/s, 10 -> ~150px/s
      const pixels = scrollSpeed * 15 * dt;
      scrollAccumulator += pixels;

      if (scrollAccumulator >= 1) {
        const toScroll = Math.floor(scrollAccumulator);
        window.scrollBy(0, toScroll);
        scrollAccumulator -= toScroll;
      }

      // Stop at bottom
      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 5;
      if (atBottom) {
        stopScroll();
        return;
      }

      scrollAnimId = requestAnimationFrame(step);
    }

    scrollAnimId = requestAnimationFrame(step);
  }

  function stopScroll() {
    isScrolling = false;
    if (scrollAnimId) {
      cancelAnimationFrame(scrollAnimId);
      scrollAnimId = null;
    }
    if (wakeLock) {
      wakeLock.release().catch(() => {});
      wakeLock = null;
    }
    updateScrollUI();
  }

  btnScrollToggle?.addEventListener('click', () => {
    if (isScrolling) {
      stopScroll();
    } else {
      startScroll();
    }
  });

  // Pause on manual user scrolling
  ['wheel', 'touchmove'].forEach((evt) => {
    window.addEventListener(
      evt,
      () => {
        if (isScrolling) {
          stopScroll();
        }
      },
      { passive: true }
    );
  });

  // --- PDF EXPORT ---
  const btnExportPdf = document.getElementById('btn-export-pdf');
  btnExportPdf?.addEventListener('click', async () => {
    if (!sheetEl) return;
    const currentKey = sheetEl.dataset.currentKey || originalKey;
    const origBtnText = btnExportPdf.textContent;
    btnExportPdf.textContent = 'Membuat PDF...';
    btnExportPdf.setAttribute('disabled', 'true');

    try {
      const meta: PdfSongMeta = {
        title: songTitle,
        artist: songArtist,
        originalKey,
        currentKey,
        capo: songCapo,
        tempo: songTempo,
        time: songTime,
        slug: songSlug,
      };
      await exportPdf(meta);
    } catch (err) {
      console.error('Gagal export PDF:', err);
      alert('Terjadi kesalahan saat mengunduh PDF.');
    } finally {
      btnExportPdf.textContent = origBtnText;
      btnExportPdf.removeAttribute('disabled');
    }
  });
});
