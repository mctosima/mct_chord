import { SITE } from '../site.config';

export interface PdfSongMeta {
  title: string;
  artist: string;
  originalKey: string;
  currentKey: string;
  capo: number;
  tempo?: number;
  time?: string;
  slug: string;
}

export async function exportPdf(meta: PdfSongMeta): Promise<void> {
  const { jsPDF } = await import('jspdf');

  // Create A4 PDF (portrait, millimeters)
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginLeft = 15;
  const marginRight = 15;
  const marginTop = 15;
  const marginBottom = 15;

  const lineHeight = 4.2;
  const fontSize = 9.5;
  const headerFontSize = 14;
  const metaFontSize = 9;

  let cursorY = marginTop;
  let pageNumber = 1;

  function drawHeader() {
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(headerFontSize);
    doc.setTextColor(14, 15, 12);
    doc.text(meta.title, marginLeft, cursorY);
    cursorY += 6;

    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(metaFontSize);
    doc.setTextColor(70, 71, 69);

    const metaParts = [`Artis: ${meta.artist}`, `Key: ${meta.currentKey}`];
    if (meta.currentKey !== meta.originalKey) {
      metaParts.push(`(Asli: ${meta.originalKey})`);
    }
    if (meta.capo > 0) {
      metaParts.push(`Capo: ${meta.capo}`);
    }
    if (meta.tempo) {
      metaParts.push(`Tempo: ${meta.tempo} BPM`);
    }
    if (meta.time) {
      metaParts.push(`Time: ${meta.time}`);
    }

    doc.text(metaParts.join('  •  '), marginLeft, cursorY);
    cursorY += 4;

    // Divider line
    doc.setDrawColor(220, 222, 218);
    doc.setLineWidth(0.3);
    doc.line(marginLeft, cursorY, pageWidth - marginRight, cursorY);
    cursorY += 6;
  }

  function drawFooter(page: number) {
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(134, 134, 133);
    const footerText = `${SITE.name}  •  Halaman ${page}`;
    doc.text(footerText, pageWidth / 2, pageHeight - 8, { align: 'center' });
  }

  // Draw first page header
  drawHeader();

  // Extract structured sections from DOM
  const sectionEls = document.querySelectorAll<HTMLElement>('.sheet-section');

  sectionEls.forEach((secEl) => {
    const titleEl = secEl.querySelector<HTMLElement>('.section-title');
    const titleText = titleEl ? titleEl.textContent?.trim() : '';

    // Collect rendered lines
    const lineEls = secEl.querySelectorAll<HTMLElement>('.line');
    const linesToDraw: { type: 'chord-lyric' | 'single' | 'empty'; chords?: string; lyrics?: string; text?: string }[] = [];

    lineEls.forEach((lineEl) => {
      if (lineEl.classList.contains('line--empty')) {
        linesToDraw.push({ type: 'empty' });
        return;
      }

      if (lineEl.classList.contains('line--chords-only')) {
        const text = lineEl.textContent || '';
        linesToDraw.push({ type: 'single', text });
        return;
      }

      if (lineEl.classList.contains('line--lyric')) {
        const text = lineEl.textContent || '';
        linesToDraw.push({ type: 'single', text });
        return;
      }

      // line--pairs
      const pairEls = lineEl.querySelectorAll<HTMLElement>('.pair');
      let chordRow = '';
      let lyricRow = '';

      pairEls.forEach((pairEl) => {
        const chordEl = pairEl.querySelector<HTMLElement>('.chord');
        const annotEl = pairEl.querySelector<HTMLElement>('.annotation');
        const lyricEl = pairEl.querySelector<HTMLElement>('.lyric');

        let chordText = chordEl ? chordEl.textContent || '' : (annotEl ? annotEl.textContent || '' : '');
        let lyricText = lyricEl ? lyricEl.textContent || '' : '';
        if (lyricText === '\u00A0') lyricText = '';

        const pairLen = Math.max(chordText.length, lyricText.length);
        chordRow += chordText.padEnd(pairLen, ' ');
        lyricRow += lyricText.padEnd(pairLen, ' ');
      });

      linesToDraw.push({
        type: 'chord-lyric',
        chords: chordRow,
        lyrics: lyricRow,
      });
    });

    // Estimate height of this section
    const titleHeight = titleText ? 6 : 0;
    let sectionHeight = titleHeight;
    linesToDraw.forEach((l) => {
      if (l.type === 'empty') sectionHeight += lineHeight;
      else if (l.type === 'single') sectionHeight += lineHeight;
      else if (l.type === 'chord-lyric') sectionHeight += lineHeight * 2;
    });

    // Page break prevention: if remaining height is insufficient, start a new page
    if (cursorY + sectionHeight > pageHeight - marginBottom && cursorY > marginTop + 25) {
      drawFooter(pageNumber);
      doc.addPage();
      pageNumber++;
      cursorY = marginTop;
      drawHeader();
    }

    // Draw section title
    if (titleText) {
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(70, 71, 69);
      doc.text(titleText, marginLeft, cursorY);
      cursorY += 5;
    }

    // Draw lines using Courier (monospace)
    doc.setFont('Courier', 'normal');
    doc.setFontSize(fontSize);

    linesToDraw.forEach((l) => {
      // Check if near bottom of page
      const requiredH = l.type === 'chord-lyric' ? lineHeight * 2 : lineHeight;
      if (cursorY + requiredH > pageHeight - marginBottom) {
        drawFooter(pageNumber);
        doc.addPage();
        pageNumber++;
        cursorY = marginTop;
        drawHeader();
        doc.setFont('Courier', 'normal');
        doc.setFontSize(fontSize);
      }

      if (l.type === 'empty') {
        cursorY += lineHeight * 0.8;
      } else if (l.type === 'single') {
        doc.setFont('Courier', 'bold');
        doc.setTextColor(22, 51, 0); // Forest green for chords
        doc.text(l.text || '', marginLeft, cursorY);
        cursorY += lineHeight;
      } else if (l.type === 'chord-lyric') {
        // Chord line
        doc.setFont('Courier', 'bold');
        doc.setTextColor(22, 51, 0); // Forest green
        doc.text(l.chords || '', marginLeft, cursorY);
        cursorY += lineHeight;

        // Lyric line
        doc.setFont('Courier', 'normal');
        doc.setTextColor(14, 15, 12); // Near-black ink
        doc.text(l.lyrics || '', marginLeft, cursorY);
        cursorY += lineHeight;
      }
    });

    cursorY += 3; // Gap between sections
  });

  drawFooter(pageNumber);

  // Save with target file name
  const cleanKey = meta.currentKey.replace('#', 'sharp');
  const filename = `${meta.slug}-key-${cleanKey}.pdf`;
  doc.save(filename);
}
