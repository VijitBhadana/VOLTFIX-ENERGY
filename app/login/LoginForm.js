'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import LoginPanel from '@/components/auth/LoginPanel';
import { getSession, safeNext } from '@/lib/auth';

export default function LoginForm({ next }) {
  const router = useRouter();
  const signup = `/signup${next ? `?next=${encodeURIComponent(next)}` : ''}`;
  return (<>
    <h1>Log in</h1>
    <p className="hint mb-7">Use the email you signed up with.</p>
    <LoginPanel next={next} autoFocus onDone={() => { router.replace(safeNext(next, getSession().user?.role === 'pro' ? '/work' : '/account')); router.refresh(); }}/>
    <p className="hint mt-5">Signed up a moment ago? Finish with the <span className="whitespace-nowrap">6-digit</span> code we emailed you on the <Link href={signup} className="text-link">sign-up page</Link>.</p>
  </>);
}
