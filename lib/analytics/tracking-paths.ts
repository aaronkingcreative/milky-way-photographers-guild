export function shouldSkipTrackingPath(path: string | null | undefined): boolean {
  if (!path) return false;
  const p = path.split('?')[0].split('#')[0].toLowerCase();
  if (p === '/api' || p.startsWith('/api/')) return true;
  if (p === '/admin' || p.startsWith('/admin/')) return true;
  if (p.startsWith('/_next/')) return true;
  if (p === '/l' || p.startsWith('/l/')) return true;
  if (p === '/sitemap.xml' || p === '/robots.txt' || p === '/favicon.ico') return true;
  if (/\.(xml|json|txt|ico|map|webmanifest)$/i.test(p)) return true;
  return false;
}
