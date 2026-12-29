'use client';
// Booking needs an account. A signed-out visitor who presses any link to the booking form gets a
// login window here, on the page they are on, and goes on to the booking once logged in.
// This is the friendly half: the rule itself is enforced by POST /api/bookings (401 without a session).
import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { X } from 'lucide-react';
import LoginPanel from './LoginPanel';
import { getSession, onLoginAsked, refreshSession, useSession } from '@/lib/auth';

/** The path of a link to the customer booking form, or null (the professionals' application is open to all). */
function bookingPath(a) {
  if (a.target && a.target !== '_self') return null;
  const u = new URL(a.href, location.href);
  if (u.origin !== location.origin || u.pathname !== '/book' || u.searchParams.get('role') === 'electrician') return null;
  return u.pathname + u.search + u.hash;
}

export default function LoginGate() {
  const router = useRouter();
  const pathname = usePathname();
  const { status } = useSession();
  const [ask, setAsk] = useState(null); // { next, onDone?, at }: open while set; `at` is the page it opened on
  const dialog = useRef(null);
  const heading = useRef(null);

  useEffect(() => onLoginAsked((a) => setAsk({ ...a, at: location.pathname })), []);

  // Capture phase on window: runs before next/link, which leaves a prevented click alone.
  useEffect(() => {
    const onClick = async (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest?.('a[href]');
      const next = a && bookingPath(a);
      if (!next || getSession().status === 'in') return;
      e.preventDefault();
      if (getSession().status === 'loading') await refreshSession();
      if (getSession().status === 'in') router.push(next); else setAsk({ next, at: location.pathname });
    };
    window.addEventListener('click', onClick, true);
    return () => window.removeEventListener('click', onClick, true);
  }, [router]);

  useEffect(() => {
    const d = dialog.current;
    if (!ask) { if (d.open) d.close(); return; }
    if (!d.open) d.showModal();
    // On a phone, focusing the email would pop the keyboard up over the message.
    (matchMedia('(pointer: fine)').matches ? d.querySelector('input') : heading.current)?.focus();
    refreshSession(); // already logged in from another tab? Then there is nothing to ask.
  }, [ask]);

  // Logged in, here or in another tab: carry on with the booking.
  useEffect(() => {
    if (!ask || status !== 'in') return;
    setAsk(null);
    if (ask.onDone) ask.onDone(); else router.push(ask.next);
  }, [ask, status, router]);

  // Left the page it opened on (browser Back).
  useEffect(() => { setAsk((a) => (a?.at === pathname ? a : null)); }, [pathname]);

  return (
    <dialog ref={dialog} className="login-gate" aria-labelledby="gate-title" aria-describedby="gate-text"
      onClose={() => setAsk(null)} onMouseDown={(e) => { if (e.target === dialog.current) setAsk(null); }}>
      {ask && <div className="login-gate-body" onClick={(e) => { if (e.defaultPrevented && e.target.closest('a')) setAsk(null); /* Sign up or Forgot password? was followed */ }}>
        <button type="button" className="login-gate-x" onClick={() => setAsk(null)} aria-label="Close"><X size={20} aria-hidden="true"/></button>
        <h2 id="gate-title" ref={heading} tabIndex={-1}>You need to log in first</h2>
        <p id="gate-text" className="hint mb-6">Log in to book a service. Your booking is then saved in your account.</p>
        <LoginPanel next={ask.next} idPrefix="gate-"/>
      </div>}
    </dialog>
  );
}
