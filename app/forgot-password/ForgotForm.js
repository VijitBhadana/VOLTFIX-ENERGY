'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { CodeField, F, PasswordField } from '@/components/forms/Field';
import { focusFirstError, post, safeNext, setUser } from '@/lib/auth';
import { track } from '@/lib/analytics';

const RESEND_WAIT = 60;

export default function ForgotForm({ next }) {
  const router = useRouter();
  const [email, setEmail] = useState(null); // set once a code was asked for
  const [errs, setErrs] = useState({}); const [msg, setMsg] = useState(null); const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);
  useEffect(() => { if (wait <= 0) return; const t = setTimeout(() => setWait(wait - 1), 1000); return () => clearTimeout(t); }, [wait]);

  async function ask(e) {
    e.preventDefault(); if (busy) return;
    const form = e.currentTarget;
    const to = String(new FormData(form).get('email') || '').trim().toLowerCase();
    setBusy(true); setErrs({}); setMsg(null);
    const r = await post('/api/auth/password/forgot', { email: to });
    setBusy(false);
    if (!r.ok) { setErrs(r.data.fields || {}); setMsg(r.data.error); focusFirstError(form); return; }
    setEmail(to); setWait(RESEND_WAIT);
  }

  async function resend() {
    if (wait > 0) return;
    setMsg(null);
    const r = await post('/api/auth/password/forgot', { email });
    if (!r.ok) { setMsg(r.data.error); return; }
    setWait(RESEND_WAIT); setMsg({ ok: 'If the address has an account, a new code is on its way. Only the newest code works.' });
  }

  async function reset(e) {
    e.preventDefault(); if (busy) return;
    const form = e.currentTarget;
    const f = Object.fromEntries(new FormData(form));
    setBusy(true); setErrs({}); setMsg(null);
    const r = await post('/api/auth/password/reset', { email, code: String(f.code).replace(/\D/g, ''), password: f.password });
    setBusy(false);
    if (!r.ok) { setErrs(r.data.fields || {}); setMsg(r.data.error); focusFirstError(form); return; }
    setUser(r.data.user);
    track('password_reset');
    router.replace(safeNext(next, '/account?reset=1'));
    router.refresh();
  }

  if (email) return (<>
    <h1>Enter the code</h1>
    <p className="hint mb-7">If <strong className="text-white">{email}</strong> has a VoltFix account, we have emailed it a 6-digit code. It works for 10 minutes. Choose your new password below.</p>
    <form onSubmit={reset}>
      <CodeField error={errs.code} autoFocus/>
      <PasswordField l="New password" n="password" autoComplete="new-password" minLength={8} error={errs.password} hint="At least 8 characters. Every device will be signed out."/>
      <button className="btn w-full" disabled={busy}>{busy ? 'Saving…' : 'Save new password'}</button>
      <div aria-live="polite">{msg && <p role={msg.ok ? 'status' : 'alert'} className={`msg ${msg.ok ? 'ok' : 'bad'}`}>{msg.ok || msg}</p>}</div>
    </form>
    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-sm">
      <button type="button" className="link-btn" onClick={resend} disabled={wait > 0}>{wait > 0 ? `Send a new code in ${wait}s` : 'Send a new code'}</button>
      <button type="button" className="link-btn" onClick={() => { setEmail(null); setMsg(null); setErrs({}); }}>Use a different email</button>
    </div>
  </>);

  return (<>
    <h1>Forgot your password?</h1>
    <p className="hint mb-7">Enter the email you signed up with. We will send you a code to choose a new password.</p>
    <form onSubmit={ask}>
      <F l="Email" n="email" type="email" autoComplete="email" inputMode="email" maxLength={120} error={errs.email} autoFocus/>
      <button className="btn w-full" disabled={busy}>{busy ? 'Sending…' : 'Send me a code'}</button>
      <div aria-live="polite">{msg && <p role="alert" className="msg bad">{msg}</p>}</div>
    </form>
    <div className="divider"/>
    <p className="hint">Remembered it? <Link href={`/login${next ? `?next=${encodeURIComponent(next)}` : ''}`} className="text-link">Log in</Link></p>
  </>);
}
