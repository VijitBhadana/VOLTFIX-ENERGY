import AuthShell from '@/components/auth/AuthShell';

export default function Layout({ children }) {
  return <AuthShell eyebrow="Password reset" heading={<>Back in with <span className="accent">a code by email</span>.</>}>{children}</AuthShell>;
}
