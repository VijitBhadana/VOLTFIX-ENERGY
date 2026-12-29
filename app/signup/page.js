import AuthShell from '@/components/auth/AuthShell';
import SignupForm from './SignupForm';

export const metadata = {
  title: 'Sign up',
  description: 'Create a free VoltFix Energy account to book home services faster and track every booking. Professionals can sign up to get jobs.',
  alternates: { canonical: '/signup' },
};

export default async function Signup({ searchParams }) {
  const q = await searchParams;
  const next = typeof q.next === 'string' ? q.next : '';
  const role = q.role === 'pro' ? 'pro' : 'customer';
  return (<AuthShell eyebrow="Create an account" heading={<>One account for <span className="accent">every service</span> at your door.</>}>
    <SignupForm next={next} role={role} />
  </AuthShell>);
}
