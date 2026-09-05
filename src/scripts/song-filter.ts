document.addEventListener('DOMContentLoaded', () => {
  const searchInput = document.getElementById('filter-search') as HTMLInputElement | null;
  const keySelect = document.getElementById('filter-key') as HTMLSelectElement | null;
  const sortSelect = document.getElementById('filter-sort') as HTMLSelectElement | null;
  const countEl = document.getElementById('song-count');
  const emptyStateEl = document.getElementById('empty-state');
  const songList = document.getElementById('song-list');

  if (!songList) return;

  const cardItems = Array.from(songList.querySelectorAll<HTMLElement>('.song-card-item'));

  function cleanString(str: string): string {
    return str
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }

  function filterAndSort() {
    const query = cleanString(searchInput?.value || '');
    const selectedKey = keySelect?.value || '';
    const sortMode = sortSelect?.value || 'title-asc';

    let visibleCount = 0;

    // Filter cards
    const visibleCards: HTMLElement[] = [];

    cardItems.forEach((card) => {
      const title = cleanString(card.dataset.title || '');
      const artist = cleanString(card.dataset.artist || '');
      const key = card.dataset.key || '';

      const matchesQuery = !query || title.includes(query) || artist.includes(query);
      const matchesKey = !selectedKey || key === selectedKey;

      if (matchesQuery && matchesKey) {
        card.style.display = '';
        visibleCount++;
        visibleCards.push(card);
      } else {
        card.style.display = 'none';
      }
    });

    // Sort visible cards
    visibleCards.sort((a, b) => {
      const titleA = a.dataset.title || '';
      const titleB = b.dataset.title || '';
      const artistA = a.dataset.artist || '';
      const artistB = b.dataset.artist || '';

      if (sortMode === 'title-asc') {
        return titleA.localeCompare(titleB);
      }
      if (sortMode === 'title-desc') {
        return titleB.localeCompare(titleA);
      }
      if (sortMode === 'artist-asc') {
        return artistA.localeCompare(artistB);
      }
      return 0;
    });

    // Re-append sorted cards in DOM
    if (songList) {
      visibleCards.forEach((card) => songList.appendChild(card));
    }

    // Update count indicator
    if (countEl) {
      countEl.textContent = visibleCount.toString();
    }

    // Toggle empty state
    if (emptyStateEl) {
      emptyStateEl.style.display = visibleCount === 0 ? 'block' : 'none';
    }
  }

  // Debounce search input
  let debounceTimeout: number | null = null;
  searchInput?.addEventListener('input', () => {
    if (debounceTimeout) clearTimeout(debounceTimeout);
    debounceTimeout = window.setTimeout(filterAndSort, 120);
  });

  keySelect?.addEventListener('change', filterAndSort);
  sortSelect?.addEventListener('change', filterAndSort);
});
