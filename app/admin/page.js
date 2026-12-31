import AdminPanel from './AdminPanel';

// Opened by logging in with the admin's email and password (components/auth/LoginPanel.js). The page itself holds no
// data: everything comes from /api/admin/*, which answers only the admin's session.
export const metadata = { title: 'Admin panel', robots: { index: false, follow: false } };
export default function Page() { return <AdminPanel />; }
