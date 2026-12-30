import AuthShell from '@/components/auth/AuthShell';

export default function Layout({ children }) {
  return <AuthShell eyebrow="Create an account" heading={<>One account for <span className="accent">every service</span> at your door.</>}>{children}</AuthShell>;
}
