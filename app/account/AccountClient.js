'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { LogOut } from 'lucide-react';
import { PasswordField } from '@/components/forms/Field';
import { focusFirstError, logout, post, useSession } from '@/lib/auth';

const when = (d) => { try { return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); } catch { return d; } };

function Bookings() {
  const [rows, setRows] = useState(null); const [err, setErr] = useState(null);
  useEffect(() => {
    let live = true;
    fetch('/api/bookings/mine', { cache: 'no-store' })
      .then(async (r) => { const d = await r.json().catch(() => ({})); if (!live) return; if (r.ok) setRows(d.bookings); else setErr(d.error || 'Could not load your bookings.'); })
      .catch(() => live && setErr('We could not reach the server. Check your connection and try again.'));
    return () => { live = false; };
  }, []);
  if (err) return <p role="alert" className="msg bad">{err}</p>;
  if (rows === null) return <><div className="skeleton"/><div className="skeleton w-2/3"/></>;
  if (!rows.length) return <p className="hint">No bookings yet. Bookings you make while logged in show up here. <Link href="/services" className="text-link">Explore services</Link></p>;
  return rows.map((b) => (<div key={b.ref} className="flex justify-between gap-4 border-t border-line py-3 first:border-t-0">
    <span>{b.service}<br/><small className="text-tx2">{b.ref} · {b.city} · {when(b.date)}</small></span>
    <span className="tag h-fit capitalize">{b.status}</span></div>));
}

function ChangePassword() {
  const [errs, setErrs] = useState({}); const [msg, setMsg] = useState(null); const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault(); if (busy) return;
    const form = e.currentTarget;
    setBusy(true); setErrs({}); setMsg(null);
    const r = await post('/api/auth/password/change', Object.fromEntries(new FormData(form)));
    setBusy(false);
    if (!r.ok) { setErrs(r.data.fields || {}); setMsg({ t: r.data.error }); focusFirstError(form); return; }
    form.reset();
    setMsg({ ok: true, t: r.data.signedOut ? `Password changed. ${r.data.signedOut} other device${r.data.signedOut > 1 ? 's were' : ' was'} signed out.` : 'Password changed.' });
  }
  return (<form onSubmit={submit}>
    <PasswordField l="Current password" n="currentPassword" autoComplete="current-password" error={errs.currentPassword}/>
    <PasswordField l="New password" n="newPassword" autoComplete="new-password" minLength={8} error={errs.newPassword} hint="At least 8 characters. Other devices will be signed out."/>
    <button className="btn btn-sm" disabled={busy}>{busy ? 'Saving…' : 'Change password'}</button>
    <div aria-live="polite">{msg && <p role={msg.ok ? 'status' : 'alert'} className={`msg ${msg.ok ? 'ok' : 'bad'}`}>{msg.t}</p>}</div>
  </form>);
}

export default function AccountClient() {
  const { status, user } = useSession();
  const router = useRouter();
  const params = useSearchParams();
  const [leaving, setLeaving] = useState(false);

  useEffect(() => { if (status === 'out' && !leaving) router.replace('/login?next=/account'); }, [status, leaving, router]);

  async function signOut(everywhere) {
    setLeaving(true);
    await logout(everywhere);
  }

  if (status !== 'in') return (<main id="main" tabIndex={-1}><section className="page-top pb-20"><div className="wrap"><div className="skeleton h-10 w-64"/><div className="skeleton w-96 max-w-full"/></div></section></main>);

  const notice = params.get('welcome') ? `Welcome, ${user.name.split(' ')[0]}! Your account is ready.` : params.get('reset') ? 'Your new password is saved and every other device is signed out.' : null;

  return (<main id="main" tabIndex={-1}><section className="page-top pb-20"><div className="wrap">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div><span className="eyebrow">My account</span><h1 className="title mt-4">Hi, {user.name.split(' ')[0]}</h1></div>
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => signOut(false)} disabled={leaving}><LogOut size={16} aria-hidden="true"/> Log out</button>
    </div>
    {notice && <p role="status" className="msg ok !mt-2 mb-6">{notice}</p>}

    <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <div className="grid gap-6 content-start">
        <div className="card static"><div className="mb-4 flex items-center justify-between gap-3"><h2 className="text-lg">Your bookings</h2><Link href="/book" className="btn btn-sm">Book a service</Link></div><Bookings/></div>
        {user.role === 'pro' && <div className="card static"><h2 className="mb-2 text-lg">Your professional profile</h2>
          <p className="hint mb-4">Tell us your trade, city and experience so we can send you jobs. We call every professional before their first job.</p>
          <Link href="/book?role=electrician" className="btn btn-ghost btn-sm">Complete your application</Link></div>}
      </div>
      <div className="grid gap-6 content-start">
        <div className="card static"><h2 className="mb-4 text-lg">Profile</h2>
          <dl className="kv"><dt>Name</dt><dd>{user.name}</dd><dt>Email</dt><dd>{user.email}</dd><dt>Mobile</dt><dd>{user.phone.replace(/^\+91(\d{5})(\d{5})$/, '+91 $1 $2')}</dd><dt>Account</dt><dd>{user.role === 'pro' ? 'Professional' : 'Customer'}</dd><dt>Member since</dt><dd>{when(user.createdAt)}</dd></dl></div>
        <div className="card static"><h2 className="mb-4 text-lg">Change password</h2><ChangePassword/></div>
        <div className="card static"><h2 className="mb-2 text-lg">Signed in somewhere else?</h2>
          <p className="hint mb-4">Lost a phone, or used a shared computer? End every session, including this one.</p>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => signOut(true)} disabled={leaving}>Log out of all devices</button></div>
      </div>
    </div>
  </div></section></main>);
}
