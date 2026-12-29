import AdminAnalytics from './AdminAnalytics';

// Private console. Not linked anywhere, not in the sitemap, disallowed in robots.txt and noindex.
export const metadata = { title: 'Analytics', robots: { index: false, follow: false } };
export default function Page() { return <AdminAnalytics />; }
