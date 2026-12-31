'use client';
import Link from 'next/link';
import { useState } from 'react';
import { F, PasswordField } from '@/components/forms/Field';
import { focusFirstError, post, setUser } from '@/lib/auth';
import { track } from '@/lib/analytics';

const withNext = (path, next) => (next ? `${path}?next=${encodeURIComponent(next)}` : path);

/**
 * Email + password, then "New to VoltFix?" with a Sign up button. Used by the login page and by the
 * login window that opens when a signed-out visitor books (LoginGate).
 * `next`: where sign-up and password reset should lead back to. `idPrefix`: keeps ids unique when
 * the page behind the window has an email field of its own.
 */
export default function LoginPanel({ next, onDone, idPrefix = '', autoFocus = false }) {
  const [errs, setErrs] = useState({}); const [msg, setMsg] = useState(null); const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault(); if (busy) return;
    const form = e.currentTarget;
    const body = Object.fromEntries(new FormData(form));
    setBusy(true); setErrs({}); setMsg(null);
    const r = await post('/api/auth/login', body);
    // The admin's email and password: straight to the panel, wherever this form was opened.
    if (r.ok && r.data.admin) { window.location.assign('/admin'); return; }
    setBusy(false);
    if (!r.ok) {
      setErrs(r.data.fields || {}); setMsg(r.data.error); focusFirstError(form);
      // Clear only the password, so a typo in it does not mean retyping the email.
      if (r.status === 401) { form.password.value = ''; form.password.focus(); }
      return;
    }
    track('login');
    setUser(r.data.user);
    onDone?.();
  }

  return (<>
    <form onSubmit={submit}>
      <F l="Email" id={`${idPrefix}email`} n="email" type="email" autoComplete="email" inputMode="email" maxLength={120} error={errs.email} autoFocus={autoFocus}/>
      <PasswordField l="Password" id={`${idPrefix}password`} n="password" autoComplete="current-password" error={errs.password}/>
      <div className="-mt-5 mb-3 text-right"><Link href={withNext('/forgot-password', next)} className="text-link inline-block py-3 text-sm">Forgot password?</Link></div>
      <button className="btn w-full" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
      <div aria-live="polite">{msg && <p role="alert" className="msg bad">{msg}</p>}</div>
    </form>
    <div className="signup-ask">
      <p>New to VoltFix?</p>
      <Link href={withNext('/signup', next)} className="btn btn-ghost w-full">Sign up</Link>
    </div>
  </>);
}
