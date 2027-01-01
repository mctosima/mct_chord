/**
 * Identitas situs. Ini satu-satunya file yang perlu diubah untuk memasang situs Anda sendiri.
 */
export const SITE = {
  /** Nama situs, tampil di judul tab dan kaki PDF. */
  name: 'MCT Chord',
  /** Logo di kiri atas: bagian berlatar hijau, lalu teks di sebelahnya. */
  logoBadge: 'MCT',
  logoText: 'Chord',
  /**
   * Isi halaman depan:
   * - 'landing': halaman perkenalan proyek ini
   * - 'songs': langsung ke daftar lagu (cocok untuk situs Anda sendiri)
   */
  home: 'landing' as 'landing' | 'songs',
};
