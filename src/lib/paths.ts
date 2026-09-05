export const href = (p: string): string => {
  const base = import.meta.env.BASE_URL || '/';
  const cleanBase = base.endsWith('/') ? base : `${base}/`;
  const cleanPath = p.startsWith('/') ? p.slice(1) : p;
  return `${cleanBase}${cleanPath}`.replace(/\/{2,}/g, '/');
};
