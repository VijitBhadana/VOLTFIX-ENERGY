import AuthShell from '@/components/auth/AuthShell';

export default function Layout({ children }) {
  return <AuthShell eyebrow="Welcome back" heading={<>Log in and pick up <span className="accent">where you left off</span>.</>}>{children}</AuthShell>;
}
