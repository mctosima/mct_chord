export {};

const button = document.getElementById('copy-prompt');
const source = document.getElementById('install-prompt');
const status = document.getElementById('copy-status');

button?.addEventListener('click', async () => {
  if (!source || !status) return;
  try {
    await navigator.clipboard.writeText(source.textContent ?? '');
    status.textContent = 'Tersalin. Tempel di asisten AI Anda.';
  } catch {
    // Clipboard ditolak browser: pilihkan teksnya supaya tinggal disalin manual.
    window.getSelection()?.selectAllChildren(source);
    status.textContent = 'Teks sudah dipilih. Salin dengan Ctrl+C atau ⌘C.';
  }
});
