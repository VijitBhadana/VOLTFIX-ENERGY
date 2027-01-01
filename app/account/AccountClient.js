'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { LogOut } from 'lucide-react';
import BookingCards from '@/components/bookings/BookingCards';
import { BookingListLoading } from '@/components/bookings/BookingList';
import { PasswordField } from '@/components/forms/Field';
import { Sk } from '@/components/ui/Skeleton';
import { focusFirstError, logout, post, useSession } from '@/lib/auth';
import { useMyBookings, when } from '@/lib/bookings';
import { useNews } from '@/lib/notifications';

function Bookings() {
  const { rows, err, reload } = useMyBookings();
  useNews(reload);
  if (err) return <p role="alert" className="msg bad">{err}</p>;
  if (!rows) return <BookingListLoading />;
  if (!rows.length) return <p className="hint">No bookings yet. Bookings you make while logged in show up here. <Link href="/services" className="text-link">Explore services</Link></p>;
  return <BookingCards rows={rows} reload={reload} />;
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
    <button className="btn btn-sm max-sm:w-full" disabled={busy}>{busy ? 'Saving…' : 'Change password'}</button>
    <div aria-live="polite">{msg && <p role={msg.ok ? 'status' : 'alert'} className={`msg ${msg.ok ? 'ok' : 'bad'}`}>{msg.t}</p>}</div>
  </form>);
}

// Said once after signing up (?welcome=1) or choosing a new password (?reset=1). A component of its own: whatever
// reads the address is left out of the ready-made HTML, and the rest of the page should be in it.
function Notice({ first }) {
  const params = useSearchParams();
  const text = params.get('welcome') ? `Welcome${first ? `, ${first}` : ''}! Your account is ready.` : params.get('reset') ? 'Your new password is saved and every other device is signed out.' : null;
  return text && <p role="status" className="msg ok !mt-2 mb-6">{text}</p>;
}

// The page stands at once, with grey blocks where the name, the profile and the bookings go: what is on it is
// known before the server has said whose it is. Nothing personal is in the HTML.
export default function AccountClient() {
  const { status, user } = useSession();
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);
  const first = user?.name.split(' ')[0];

  useEffect(() => { if (status === 'out' && !leaving) router.replace('/login?next=/account'); }, [status, leaving, router]);

  async function signOut(everywhere) {
    setLeaving(true);
    await logout(everywhere);
  }

  const profile = [
    ['Name', user?.name, 'w-36'], ['Email', user?.email, 'w-44'], ['Mobile', user?.phone.replace(/^\+91(\d{5})(\d{5})$/, '+91 $1 $2'), 'w-32'],
    ['Account', user && (user.role === 'pro' ? 'Professional' : 'Customer'), 'w-20'], ['Member since', user && when(user.createdAt), 'w-24'],
  ];

  return (<main id="main" tabIndex={-1} aria-busy={!user}><section className="page-top pb-20"><div className="wrap">
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
      <div className="min-w-0"><span className="eyebrow">My account</span><h1 className="title mt-2 sm:mt-4">Hi, {first || <Sk className="inline-block h-[.8em] w-28 align-[-.05em]" />}</h1></div>
      <button type="button" className="btn btn-ghost btn-sm mb-3 sm:mb-0" onClick={() => signOut(false)} disabled={leaving}><LogOut size={16} aria-hidden="true"/> Log out</button>
    </div>
    <Suspense><Notice first={first} /></Suspense>

    <div className="mt-3 grid gap-4 sm:mt-6 sm:gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <div className="grid content-start gap-4 sm:gap-6">
        <div className="card static"><div className="mb-4 flex items-center justify-between gap-3"><h2 className="text-lg">Your bookings</h2><Link href="/book" className="btn btn-sm">Book a service</Link></div><Bookings/></div>
        {user?.role === 'pro' && <div className="card static"><h2 className="mb-2 text-lg">Your work</h2>
          <p className="hint mb-4">New requests, your jobs, and the services you offer.</p>
          <Link href="/work" className="btn btn-sm max-sm:w-full">My jobs</Link></div>}
      </div>
      <div className="grid content-start gap-4 sm:gap-6">
        <div className="card static"><h2 className="mb-4 text-lg">Profile</h2>
          <dl className="kv">{profile.map(([name, value, w]) => [<dt key={name}>{name}</dt>, <dd key={`${name}-v`}>{value || <Sk className={`my-1 h-[15px] max-w-full ${w}`} />}</dd>])}</dl></div>
        <div className="card static"><h2 className="mb-4 text-lg">Change password</h2><ChangePassword/></div>
        <div className="card static"><h2 className="mb-2 text-lg">Signed in somewhere else?</h2>
          <p className="hint mb-4">Lost a phone, or used a shared computer? End every session, including this one.</p>
          <button type="button" className="btn btn-ghost btn-sm max-sm:w-full" onClick={() => signOut(true)} disabled={leaving}>Log out of all devices</button></div>
      </div>
    </div>
  </div></section></main>);
}
