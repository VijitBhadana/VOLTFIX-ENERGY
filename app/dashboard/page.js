import DashboardClient from './DashboardClient';

// Personal page — keep it out of search results.
export const metadata = { title: 'My bookings', robots: { index: false, follow: false } };
export default function Dashboard() { return <DashboardClient />; }
