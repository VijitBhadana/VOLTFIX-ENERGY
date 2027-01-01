'use client';
// The signed-in customer's bookings: start code, who comes, and what they can do (cancel, rate, complain).
import Link from 'next/link';
import { useState } from 'react';
import { Flag, Phone, Star } from 'lucide-react';
import { sel, F } from '@/components/forms/Field';
import Ask from '@/components/ui/Ask';
import { Rating, StarPicker } from '@/components/ui/Stars';
import { post } from '@/lib/auth';
import { isLive, mobile, statusOf, today, when } from '@/lib/bookings';

export const StartCode = ({ code, note }) => (<div className="start-code"><span>Your start code</span><b aria-label={code.split('').join(' ')}>{code.slice(0, 3)} {code.slice(3)}</b><small>{note}</small></div>);

function Rate({ b, onDone }) {
  const [stars, setStars] = useState(0); const [err, setErr] = useState(null); const [busy, setBusy] = useState(false);
  async function send(e) {
    e.preventDefault();
    if (!stars) { setErr('Pick 1 to 5 stars'); return; }
    setBusy(true);
    const r = await post(`/api/bookings/${b.ref}/rate`, { stars, comment: new FormData(e.currentTarget).get('comment') });
    setBusy(false);
    if (r.ok) onDone(); else setErr(r.data.error);
  }
  return (<form onSubmit={send} className="mt-4"><p className="mb-1 font-semibold text-white">How was {b.pro.name}?</p>
    <StarPicker value={stars} onChange={(n) => { setStars(n); setErr(null); }} />
    <F l="Comment (optional)" n="comment" id={`c-${b.ref}`}><textarea id={`c-${b.ref}`} name="comment" rows={2} maxLength={500} /></F>
    <button className="btn btn-sm" disabled={busy}>{busy ? 'Sending…' : 'Send rating'}</button>{err && <p role="alert" className="msg bad">{err}</p>}</form>);
}

function Complain({ b, onDone, onClose }) {
  const [errs, setErrs] = useState({}); const [msg, setMsg] = useState(null); const [busy, setBusy] = useState(false);
  const id = `m-${b.ref}`;
  async function send(e) {
    e.preventDefault(); setBusy(true);
    const r = await post(`/api/bookings/${b.ref}/complain`, { message: new FormData(e.currentTarget).get('message') });
    setBusy(false);
    if (r.ok) onDone(); else { setErrs(r.data.fields || {}); setMsg(r.data.fields ? null : r.data.error); }
  }
  return (<form onSubmit={send} className="mt-4 w-full"><F l={`What went wrong with ${b.pro.name}?`} n="message" id={id} error={errs.message} hint="Only VoltFix sees this, not the professional.">
    <textarea {...sel(id, errs.message, { name: 'message', required: true, rows: 3, minLength: 10, maxLength: 1000, autoFocus: true })} /></F>
    <div className="flex flex-wrap gap-3"><button className="btn btn-sm" disabled={busy}>{busy ? 'Sending…' : 'Send complaint'}</button><button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>Close</button></div>
    {msg && <p role="alert" className="msg bad">{msg}</p>}</form>);
}

function Card({ b, reload }) {
  const [complain, setComplain] = useState(false);
  const waiting = b.status === 'new' && b.date >= today();
  const cancel = async () => { const r = await post(`/api/bookings/${b.ref}/cancel`); if (!r.ok) return r.data.error; await reload(); };
  return (<li className="job">
    <div className="job-top"><h3>{b.service}</h3><span className={`tag ${isLive(b) ? 'live' : ''}`}>{statusOf(b)}</span></div>
    <p className="job-sub"><span>{when(b.date)}</span><span>{b.city}</span><span>{b.ref}</span></p>
    {waiting && <p className="hint mt-3">Every professional for this service in {b.city} has your request. You get a notification here on the website as soon as one accepts.</p>}
    {b.status === 'new' && !waiting && <p className="hint mt-3">No professional accepted it in time. Nothing was charged. <Link href="/book" className="text-link">Book another day</Link></p>}
    {b.pro && <div className="job-who"><p className="min-w-0"><b>{b.pro.name}</b><span className="ml-2 text-[14px] text-tx2"><Rating stars={b.pro.stars} n={b.pro.ratings} /></span></p>
      {b.pro.phone && <a className="btn btn-ghost btn-sm" href={`tel:${b.pro.phone}`}><Phone size={16} aria-hidden="true" /> {mobile(b.pro.phone)}</a>}</div>}
    {b.code && (waiting || b.status === 'accepted') && <StartCode code={b.code} note="Tell it to the professional only when they are at your door." />}
    {b.status === 'completed' && b.pro && (b.review ? <p className="hint mt-3 flex items-center gap-1.5"><Star size={15} fill="currentColor" className="text-[#f5c451]" aria-hidden="true" /> You gave {b.review.stars} star{b.review.stars > 1 ? 's' : ''}{b.review.comment && `: “${b.review.comment}”`}</p> : <Rate b={b} onDone={reload} />)}
    {b.complaint && <p className="hint mt-3">{b.complaint === 'open' ? 'We have your complaint and are looking into it.' : 'Your complaint has been dealt with.'}</p>}
    {(waiting || b.status === 'accepted' || (b.pro && b.complaint !== 'open')) && <div className="job-do">
      {(waiting || b.status === 'accepted') && <Ask question="Cancel this booking?" yes="Cancel booking" no="Keep it" act={cancel}>Cancel booking</Ask>}
      {b.pro && b.complaint !== 'open' && (complain ? <Complain b={b} onClose={() => setComplain(false)} onDone={() => { setComplain(false); reload(); }} />
        : <button type="button" className="btn btn-ghost btn-sm" onClick={() => setComplain(true)}><Flag size={15} aria-hidden="true" /> Complain</button>)}
    </div>}
  </li>);
}

export default function BookingCards({ rows, reload }) {
  return <ul>{rows.map((b) => <Card key={b.ref} b={b} reload={reload} />)}</ul>;
}
