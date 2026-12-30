import ForgotForm from './ForgotForm';

export const metadata = {
  title: 'Reset your password',
  robots: { index: false, follow: true },
  alternates: { canonical: '/forgot-password' },
};

export default async function ForgotPassword({ searchParams }) {
  const q = await searchParams;
  const next = typeof q.next === 'string' ? q.next : '';
  return <ForgotForm next={next} />;
}
