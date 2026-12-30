import LoginForm from './LoginForm';

export const metadata = {
  title: 'Log in',
  description: 'Log in to VoltFix Energy to see your bookings and book home services faster.',
  alternates: { canonical: '/login' },
};

export default async function Login({ searchParams }) {
  const q = await searchParams;
  const next = typeof q.next === 'string' ? q.next : '';
  return <LoginForm next={next} />;
}
