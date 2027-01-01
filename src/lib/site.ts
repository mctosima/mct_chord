/** Repositori asal, tujuan tautan pemasangan. */
export const UPSTREAM = 'mctosima/mct_chord';

/**
 * Alamat GitHub Pages dari nama repositori. GitHub Actions mengisi GITHUB_REPOSITORY,
 * sehingga situs hasil fork memakai alamatnya sendiri tanpa mengubah konfigurasi.
 */
export function pagesAddress(repository: string = UPSTREAM): { site: string; base: string } {
  const [owner, repo] = repository.split('/');
  const host = `${owner.toLowerCase()}.github.io`;
  return { site: `https://${host}`, base: repo.toLowerCase() === host ? '/' : `/${repo}` };
}

export const repoUrl = (repository: string = UPSTREAM): string => `https://github.com/${repository}`;
