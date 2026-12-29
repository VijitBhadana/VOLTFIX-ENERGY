'use client';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { track } from '@/lib/analytics';
import { useSession } from '@/lib/auth';

// PERF: recharts (~100 KB gzipped) used to ship in this page's main bundle. It is now loaded on demand.
const EnergyChart = dynamic(() => import('./EnergyChart'), { ssr: false, loading: () => <div className="skeleton" style={{ height: 260 }} /> });

const KEY = 'vf_bookings';
const readSaved = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
const when = d => { try { return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); } catch { return d; } };

export default function DashboardClient() {
  const [email, setEmail] = useState(''); const [ref, setRef] = useState('');
  const [rows, setRows] = useState(null); const [busy, setBusy] = useState(false); const [err, setErr] = useState(null);
  const { status } = useSession();
  const [mine, setMine] = useState(null); // bookings of the signed-in account

  useEffect(() => {
    if (status !== 'in') return;
    fetch('/api/bookings/mine', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : { bookings: [] })).then((d) => setMine(d.bookings || [])).catch(() => setMine([]));
  }, [status]);

  async function lookup(items) {
    setBusy(true); setErr(null);
    try {
      const res = await fetch('/api/bookings/lookup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items }) });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) { setErr(d.fields ? Object.values(d.fields)[0] : d.error || 'Could not load bookings.'); return null; }
      setRows(d.bookings); return d.bookings;
    } catch { setErr('We could not reach the server. Check your connection and try again.'); return null; }
    finally { setBusy(false); }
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

  return (<main id="main" tabIndex={-1}><section className="page-top"><div className="wrap"><div className="eyebrow">My bookings</div><h1 className="title">Your bookings and energy</h1>
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="card static"><h2 className="mb-4 text-lg">Your bookings</h2>
        <form onSubmit={submit} className="mb-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
          <input aria-label="Booking reference" required value={ref} onChange={e => setRef(e.target.value)} placeholder="Reference (VF-XXXXXXXX)" autoCapitalize="characters" className="input"/>
          <input aria-label="Email" type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="Email you booked with" autoComplete="email" className="input"/>
          <button className="btn btn-sm" disabled={busy}>{busy ? 'Checking…' : 'Find'}</button></form>
        {status === 'in' ? <p className="hint mb-4">Bookings made while logged in are in <Link className="text-volt underline" href="/account">your account</Link>{mine?.length ? ` (${mine.length})` : ''}. Use the form for bookings made without logging in.</p>
          : <p className="hint mb-4"><Link className="text-volt underline" href="/login?next=/account">Log in</Link> to see every booking without references.</p>}
        <div aria-live="polite">
          {err && <p role="alert" className="msg bad">{err}</p>}
          {rows === null ? <p className="hint">Enter the reference we gave you when you booked, plus your email.</p> : rows.length === 0 ? <p className="hint">No booking found for that reference and email. <Link className="text-volt underline" href="/book">Book a service</Link></p> :
            rows.map(b => <div key={b.ref} className="flex justify-between gap-4 border-t border-line py-3"><span>{b.service}<br/><small className="text-tx2">{b.ref} · {b.city} · {when(b.date)}</small></span><span className="tag h-fit capitalize">{b.status}</span></div>)}</div></div>
      <div className="card static"><div className="mb-4 flex items-center justify-between gap-3"><h2 className="text-lg">Solar output (kWh)</h2><span className="tag live">Sample data</span></div><EnergyChart/><p className="hint mt-3">Illustrative figures. Live inverter data will appear here once your system is connected.</p></div>
    </div></div></section></main>);
}
