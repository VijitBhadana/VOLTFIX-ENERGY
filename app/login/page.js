import AuthShell from '@/components/auth/AuthShell';
import LoginForm from './LoginForm';

export const metadata = {
  title: 'Log in',
  description: 'Log in to VoltFix Energy to see your bookings and book home services faster.',
  alternates: { canonical: '/login' },
};

export default async function Login({ searchParams }) {
  const q = await searchParams;
  const next = typeof q.next === 'string' ? q.next : '';
  return (<AuthShell eyebrow="Welcome back" heading={<>Log in and pick up <span className="accent">where you left off</span>.</>}>
    <LoginForm next={next} />
  </AuthShell>);
}
