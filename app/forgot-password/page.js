import AuthShell from '@/components/auth/AuthShell';
import ForgotForm from './ForgotForm';

export const metadata = {
  title: 'Reset your password',
  robots: { index: false, follow: true },
  alternates: { canonical: '/forgot-password' },
};

export default async function ForgotPassword({ searchParams }) {
  const q = await searchParams;
  const next = typeof q.next === 'string' ? q.next : '';
  return (<AuthShell eyebrow="Password reset" heading={<>Back in with <span className="accent">a code by email</span>.</>}>
    <ForgotForm next={next} />
  </AuthShell>);
}
