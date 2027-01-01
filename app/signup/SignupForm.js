'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { CodeField, F, PasswordField } from '@/components/forms/Field';
import { focusFirstError, post, safeNext, setUser } from '@/lib/auth';
import { track } from '@/lib/analytics';
import IdentityFields, { identityProblems } from './IdentityFields';

// The sign-up "ticket" lives in sessionStorage (this tab only, gone when it closes): the code from
// the email only works together with it, so it has to survive a reload of this page.
const KEY = 'vf_signup';
const RESEND_WAIT = 60;
const readPending = () => { try { const p = JSON.parse(sessionStorage.getItem(KEY) || 'null'); return p && Date.now() - p.at < 55 * 60e3 ? p : null; } catch { return null; } };
const savePending = (p) => { try { sessionStorage.setItem(KEY, JSON.stringify(p)); } catch {} };
const dropPending = () => { try { sessionStorage.removeItem(KEY); } catch {} };

function useCountdown() {
  const [left, setLeft] = useState(0);
  useEffect(() => { if (left <= 0) return; const t = setTimeout(() => setLeft(left - 1), 1000); return () => clearTimeout(t); }, [left]);
  return [left, setLeft];
}

export default function SignupForm({ next, role: initialRole }) {
  const router = useRouter();
  const [pending, setPending] = useState(null);
  const [role, setRole] = useState(initialRole === 'pro' ? 'pro' : 'customer');
  const [photo, setPhoto] = useState(null); // the Aadhaar card, as a data URL: only in memory, never kept in the browser
  const [errs, setErrs] = useState({}); const [msg, setMsg] = useState(null); const [busy, setBusy] = useState(false);
  const [wait, setWait] = useCountdown();
  const codeForm = useRef(null);
  const back = next ? `?next=${encodeURIComponent(next)}` : ''; // keeps the way back to the booking

  useEffect(() => {
    const p = readPending();
    if (p) { setPending(p); setWait(Math.max(0, RESEND_WAIT - Math.round((Date.now() - p.sent) / 1000))); }
  }, [setWait]);

  async function start(e) {
    e.preventDefault(); if (busy) return;
    const form = e.currentTarget;
    const body = Object.fromEntries(new FormData(form));
    if (role === 'pro') {
      body.aadhaarPhoto = photo || '';
      const problems = identityProblems(body);
      if (Object.keys(problems).length) { setErrs(problems); setMsg('Please check the highlighted fields and try again.'); focusFirstError(form); return; }
    }
    setBusy(true); setErrs({}); setMsg(null);
    const r = await post('/api/auth/signup', body);
    setBusy(false);
    if (!r.ok) { setErrs(r.data.fields || {}); setMsg(r.data.error); focusFirstError(form); return; }
    const p = { ticket: r.data.ticket, email: String(body.email).trim().toLowerCase(), role: body.role, at: Date.now(), sent: Date.now() };
    savePending(p); setPending(p); setWait(RESEND_WAIT); setPhoto(null);
    track('sign_up_started', { role: body.role });
  }

  async function verify(e) {
    e.preventDefault(); if (busy) return;
    const form = e.currentTarget;
    const code = String(new FormData(form).get('code') || '').replace(/\D/g, '');
    setBusy(true); setErrs({}); setMsg(null);
    const r = await post('/api/auth/signup/verify', { ticket: pending.ticket, code });
    setBusy(false);
    if (!r.ok) {
      setErrs(r.data.fields || {});
      setMsg(r.status === 409 && r.data.reason !== 'aadhaar' ? <>This email already has an account. <Link href={`/login${back}`} className="text-link">Log in</Link> or <Link href={`/forgot-password${back}`} className="text-link">reset the password</Link>.</> : r.data.error);
      if (r.status === 409) dropPending();
      focusFirstError(form); return;
    }
    dropPending();
    setUser(r.data.user);
    track('sign_up', { role: r.data.user.role });
    router.replace(safeNext(next, r.data.user.role === 'pro' ? '/work' : '/account?welcome=1'));
    router.refresh();
  }

  async function resend() {
    if (wait > 0 || busy) return;
    setMsg(null); setErrs({});
    const r = await post('/api/auth/signup/resend', { ticket: pending.ticket });
    if (r.status === 429) { setWait(Number(r.data.retryAfter) || RESEND_WAIT); setMsg(r.data.error); return; }
    if (!r.ok) { setMsg(r.data.error); return; }
    const p = { ...pending, sent: Date.now() }; savePending(p); setPending(p); setWait(RESEND_WAIT);
    setMsg({ ok: 'A new code is on its way. Only the newest code works.' });
    codeForm.current?.code?.focus();
  }

  function startOver() { dropPending(); setPending(null); setMsg(null); setErrs({}); }

  if (pending) return (<>
    <h1>Check your email</h1>
    <p className="hint mb-7">We sent a 6-digit code to <strong className="text-white">{pending.email}</strong>. Enter it here to create your account. It works for 10 minutes. No email? Check spam or promotions.</p>
    <form ref={codeForm} onSubmit={verify}>
      <CodeField error={errs.code} autoFocus/>
      <button className="btn w-full" disabled={busy}>{busy ? 'Checking…' : 'Create my account'}</button>
      <div aria-live="polite">{msg && <p role={msg.ok ? 'status' : 'alert'} className={`msg ${msg.ok ? 'ok' : 'bad'}`}>{msg.ok || msg}</p>}</div>
    </form>
    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-sm">
      <button type="button" className="link-btn" onClick={resend} disabled={wait > 0}>{wait > 0 ? `Send a new code in ${wait}s` : 'Send a new code'}</button>
      <button type="button" className="link-btn" onClick={startOver}>Use a different email</button>
    </div>
  </>);

  return (<>
    <h1>Create your account</h1>
    <p className="hint mb-7">Already have one? <Link href={`/login${back}`} className="text-link">Log in</Link></p>
    <form onSubmit={start}>
      <div className="hp" aria-hidden="true"><label>Leave this empty<input name="website" tabIndex={-1} autoComplete="off"/></label></div>
      <fieldset className="role-pick"><legend className="sr-only">I want to</legend>
        <label><input type="radio" name="role" value="customer" checked={role === 'customer'} onChange={() => setRole('customer')}/><span><b>Book services</b><small>Cleaning, repairs, salon, solar and more at home</small></span></label>
        <label><input type="radio" name="role" value="pro" checked={role === 'pro'} onChange={() => setRole('pro')}/><span><b>Work as a professional</b><small>Get jobs in your city from customers near you</small></span></label>
      </fieldset>
      <F l="Full name" n="name" autoComplete="name" minLength={2} maxLength={80} error={errs.name} hint={role === 'pro' ? 'Exactly as on your Aadhaar card.' : undefined}/>
      <F l="Email" n="email" type="email" autoComplete="email" inputMode="email" maxLength={120} error={errs.email} hint="We send a code here to confirm it is yours."/>
      <F l="Mobile number" n="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="98765 43210" minLength={10} maxLength={20} error={errs.phone}/>
      <PasswordField l="Password" n="password" autoComplete="new-password" minLength={8} error={errs.password} hint="At least 8 characters. A few words you will remember work well."/>
      {role === 'pro' && <IdentityFields errs={errs} photo={photo} onPhoto={setPhoto} onError={(field, message) => setErrs((e) => ({ ...e, [field]: message }))}/>}
      <button className="btn w-full" disabled={busy}>{busy ? 'Sending code…' : 'Continue'}</button>
      <div aria-live="polite">{msg && <p role="alert" className="msg bad">{msg}</p>}</div>
      <p className="hint mt-5 text-[13px]">By creating an account you agree to how we handle your data in our <Link href="/privacy" className="text-link">privacy policy</Link>.</p>
    </form>
  </>);
}
