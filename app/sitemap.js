import { SITE_URL, PUBLIC_ROUTES } from '@/lib/site';

const PRIORITY = { '/': 1, '/services': 0.9, '/compare': 0.9, '/calculator': 0.9, '/book': 0.8, '/privacy': 0.2 };
const BUILT = new Date();
export default function sitemap() {
  return PUBLIC_ROUTES.map((p) => ({ lastModified: BUILT, url: `${SITE_URL}${p === '/' ? '' : p}`, changeFrequency: p === '/privacy' ? 'yearly' : 'weekly', priority: PRIORITY[p] ?? 0.5 }));
}
