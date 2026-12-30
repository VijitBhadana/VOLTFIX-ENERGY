'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { BookingList, BookingListLoading } from '@/components/bookings/BookingList';
import { track } from '@/lib/analytics';
import { useSession } from '@/lib/auth';
import { useMyBookings } from '@/lib/bookings';
import EnergyChart from './EnergyChart';

const KEY = 'vf_bookings';
const readSaved = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };

export default function DashboardClient() {
  const [email, setEmail] = useState(''); const [ref, setRef] = useState('');
  const [rows, setRows] = useState(null); const [err, setErr] = useState(null);
  const [asking, setAsking] = useState(0); // how many bookings are being looked up right now
  const { status } = useSession();
  const { rows: mine } = useMyBookings(); // bookings of the signed-in account

  async function lookup(items) {
    setAsking(items.length); setErr(null);
    try {
      const res = await fetch('/api/bookings/lookup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items }) });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) { setErr(d.fields ? Object.values(d.fields)[0] : d.error || 'Could not load bookings.'); return null; }
      setRows(d.bookings); return d.bookings;
    } catch { setErr('We could not reach the server. Check your connection and try again.'); return null; }
    finally { setAsking(0); }
  }

  // Bookings made on this device load automatically — no email needed.
  useEffect(() => { const saved = readSaved(); if (saved.length) lookup(saved); }, []);

  async function submit(e) {
    e.preventDefault();
    const found = await lookup([{ ref: ref.trim(), email: email.trim() }]);
    if (found === null) return;
    track('booking_lookup', { found: found.length > 0 });
    if (found.length) { try { const list = [...found.map(b => ({ ref: b.ref, email: email.trim().toLowerCase() })), ...readSaved().filter(s => !found.some(b => b.ref === s.ref))]; localStorage.setItem(KEY, JSON.stringify(list.slice(0, 10))); } catch {} }
  }

  return (<main id="main" tabIndex={-1}><section className="page-top"><div className="wrap"><div className="eyebrow">My bookings</div><h1 className="title mb-6">Your bookings and energy</h1>
    <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
      <div className="card static min-w-0"><h2 className="mb-4 text-lg">Your bookings</h2>
        <form onSubmit={submit} className="mb-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
          <input aria-label="Booking reference" required value={ref} onChange={e => setRef(e.target.value)} placeholder="Reference (VF-XXXXXXXX)" autoCapitalize="characters" autoComplete="off" spellCheck={false} className="input"/>
          <input aria-label="Email" type="email" inputMode="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="Email you booked with" autoComplete="email" className="input"/>
          <button className="btn btn-sm" disabled={asking > 0}>{asking ? 'Checking…' : 'Find'}</button></form>
        {status === 'in' ? <p className="hint mb-4">Bookings made while logged in are in <Link className="text-volt underline" href="/account">your account</Link>{mine?.length ? ` (${mine.length})` : ''}. Use the form for bookings made without logging in.</p>
          : <p className="hint mb-4"><Link className="text-volt underline" href="/login?next=/account">Log in</Link> to see every booking without references.</p>}
        <div aria-live="polite">
          {err && <p role="alert" className="msg bad">{err}</p>}
          {/* asked again: the rows on screen stay, a shade darker, until the new ones are here */}
          {rows?.length ? <div className={`transition-opacity ${asking ? 'opacity-50' : ''}`}><BookingList rows={rows} /></div>
            : asking ? <BookingListLoading n={Math.min(asking, 3)} />
            : rows ? <p className="hint">No booking found for that reference and email. <Link className="text-volt underline" href="/book">Book a service</Link></p>
            : <p className="hint">Enter the reference we gave you when you booked, plus your email.</p>}</div></div>
      <div className="card static min-w-0"><div className="flex items-center justify-between gap-3"><h2 className="text-lg">Solar output (kWh)</h2><span className="tag live shrink-0">Sample data</span></div><EnergyChart/><p className="hint mt-1">Illustrative figures. Live inverter data will appear here once your system is connected.</p></div>
    </div></div></section></main>);
}
