'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Ban, X } from 'lucide-react';
import { F, PasswordField } from '@/components/forms/Field';
import { Loading, Sk } from '@/components/ui/Skeleton';
import { post } from '@/lib/auth';
import { Rating } from '@/components/ui/Stars';
import { when } from '@/lib/bookings';
import { ApplicationDetails, Banned, BookingRow, ComplaintRow, Listing, mobile, stamp } from './parts';

/** POST that a form waits for: { busy, errs, msg, send }. */
function useSend(path, onDone) {
  const [state, setState] = useState({ busy: false, errs: {}, msg: null });
  const send = async (e) => {
    e.preventDefault();
    if (state.busy) return;
    const body = Object.fromEntries(new FormData(e.currentTarget));
    setState({ busy: true, errs: {}, msg: null });
    const r = await post(path, body);
    const errs = r.data.fields || {};
    setState({ busy: false, errs, msg: r.ok || Object.keys(errs).length ? null : r.data.error });
    if (r.ok) onDone(r.data);
  };
  return { ...state, send };
}

/** The full number and the photo of the card, after the admin password. Kept in memory only, gone when the sheet closes. */
function Identity({ id, identity }) {
  const [ask, setAsk] = useState(false); const [full, setFull] = useState(null);
  const { busy, errs, msg, send } = useSend(`/api/admin/users/${id}/identity`, setFull);
  return (<section><h3>Aadhaar</h3>
    <dl className="kv"><dt>Number</dt><dd>{full ? full.number.replace(/(\d{4})(?=\d)/g, '$1 ') : identity.aadhaar || 'Cannot be read'}</dd>
      <dt>Date of birth</dt><dd>{identity.dob ? when(identity.dob) : '–'}</dd><dt>Consent given</dt><dd>{stamp(identity.consentAt)}</dd></dl>
    {full ? <><img src={full.photo} alt="Photo of the Aadhaar card" className="adm-card" /><button type="button" className="link-btn" onClick={() => { setFull(null); setAsk(false); }}>Hide</button></>
      : ask ? <form onSubmit={send} className="mt-4"><PasswordField l="Admin password" id="adm-pw" n="password" autoComplete="current-password" autoFocus error={errs.password} hint="Every look at someone’s Aadhaar is written to Activity." />
        <button className="btn btn-sm" disabled={busy}>{busy ? 'Opening…' : 'Show'}</button>{msg && <p role="alert" className="msg bad">{msg}</p>}</form>
        : <button type="button" className="btn btn-ghost btn-sm mt-4" onClick={() => setAsk(true)}>Show full number and photo</button>}
  </section>);
}

function BanBox({ user, onDone }) {
  const [ask, setAsk] = useState(false);
  const { busy, errs, msg, send } = useSend(`/api/admin/users/${user.id}/${user.bannedAt ? 'unban' : 'ban'}`, onDone);
  if (user.bannedAt) return (<section className="adm-danger"><h3>Banned since {stamp(user.bannedAt)}</h3><p className="hint mb-4">Reason: {user.banReason}</p>
    <form onSubmit={send}><button className="btn btn-ghost btn-sm" disabled={busy}>{busy ? 'Saving…' : 'Remove the ban'}</button>{msg && <p role="alert" className="msg bad">{msg}</p>}</form></section>);
  return (<section className="adm-danger"><h3>Ban permanently</h3>
    <p className="hint mb-4">{user.name} is logged out everywhere at once and cannot log in again, or sign up again with the same email, mobile{user.role === 'pro' ? ' or Aadhaar number' : ''}. {user.role === 'pro' ? 'Jobs accepted but not started go to other professionals.' : 'Open bookings are cancelled.'}</p>
    {ask ? <form onSubmit={send}><F l="Reason" id="ban-reason" n="reason" maxLength={300} autoComplete="off" autoFocus error={errs.reason} hint="Only admins see this." />
      <div className="flex flex-wrap gap-3"><button className="btn btn-sm adm-ban" disabled={busy}><Ban size={16} aria-hidden="true" /> {busy ? 'Banning…' : `Ban ${user.name.split(' ')[0]}`}</button><button type="button" className="btn btn-ghost btn-sm" onClick={() => setAsk(false)}>Cancel</button></div>
      {msg && <p role="alert" className="msg bad">{msg}</p>}</form>
      : <button type="button" className="btn btn-sm adm-ban" onClick={() => setAsk(true)}><Ban size={16} aria-hidden="true" /> Ban this account</button>}
  </section>);
}

/** Everything about one buyer or professional, in a window over the list. `id`: whose, or null while closed. */
export default function UserSheet({ id, onClose, onChanged }) {
  const dialog = useRef(null);
  const [data, setData] = useState(null); const [err, setErr] = useState(null);

  const load = useCallback(async () => {
    const res = await fetch(`/api/admin/users/${id}`, { cache: 'no-store' }).catch(() => null);
    const d = await res?.json().catch(() => null);
    if (res?.ok && d) { setData(d); setErr(null); } else setErr(d?.error || 'We could not reach the server. Please try again.');
  }, [id]);
  useEffect(() => {
    const d = dialog.current;
    setData(null); setErr(null);
    if (!id) { if (d.open) d.close(); return; }
    if (!d.open) d.showModal();
    load();
  }, [id, load]);

  const u = data?.user;
  return (<dialog ref={dialog} className="login-gate adm-sheet" aria-labelledby="sheet-title" onClose={onClose} onMouseDown={(e) => { if (e.target === dialog.current) dialog.current.close(); }}>
    {id && <div className="login-gate-body">
      <button type="button" className="login-gate-x" onClick={() => dialog.current.close()} aria-label="Close"><X size={20} aria-hidden="true" /></button>
      <h2 id="sheet-title">{u ? u.name : err ? 'Something went wrong' : 'Loading…'}</h2>
      {err && <p role="alert" className="msg bad">{err}</p>}
      {!u && !err && <Loading><Sk className="mb-3 h-5 w-40" /><Sk className="mb-3 h-4 w-full" /><Sk className="mb-3 h-4 w-3/4" /><Sk className="h-4 w-2/3" /></Loading>}
      {u && <>
        <p className="mb-4 flex flex-wrap gap-2"><span className="tag">{u.role === 'pro' ? 'Professional' : 'Buyer'}</span>{u.bannedAt && <Banned />}</p>
        <dl className="kv"><dt>Email</dt><dd><a className="text-link" href={`mailto:${u.email}`}>{u.email}</a></dd><dt>Mobile</dt><dd><a className="text-link" href={`tel:${u.phone}`}>{mobile(u.phone)}</a></dd>
          <dt>Joined</dt><dd>{stamp(u.createdAt)}</dd><dt>Last login</dt><dd>{stamp(u.lastLoginAt)}</dd><dt>Logged in on</dt><dd>{u.sessions} device{u.sessions === 1 ? '' : 's'}</dd></dl>
        {data.identity && <Identity key={u.id} id={u.id} identity={data.identity} />}
        {(u.role === 'pro' || data.applications.length > 0) && <section><h3>Application</h3>
          {data.applications.length ? <ul className="adm-list">{data.applications.map((a) => <li key={a.id} className="adm-row"><span className="text-[14px] text-tx2">Sent {when(a.createdAt)}</span><Listing status={a.status} /><ApplicationDetails a={a} /></li>)}</ul> : <p className="hint">Has not sent the application form yet.</p>}</section>}
        {u.role === 'pro' && <section><h3>Jobs ({data.jobs.length})</h3><p className="hint mb-1">{data.rating.stars ? <>Rating <Rating stars={data.rating.stars} n={data.rating.n} /></> : 'No ratings yet.'}</p>
          {data.jobs.length > 0 && <ul className="adm-list">{data.jobs.map((b) => <BookingRow key={b.id} b={b} />)}</ul>}</section>}
        {data.complaints.length > 0 && <section><h3>Complaints ({data.complaints.length})</h3><ul className="adm-list">{data.complaints.map((c) => <ComplaintRow key={c.id} c={c} />)}</ul></section>}
        <section><h3>Bookings ({data.bookings.length})</h3>
          {data.bookings.length ? <ul className="adm-list">{data.bookings.map((b) => <BookingRow key={b.id} b={b} />)}</ul> : <p className="hint">No bookings.</p>}</section>
        <BanBox key={`${u.id}${u.bannedAt}`} user={u} onDone={() => { load(); onChanged(); }} />
      </>}
    </div>}
  </dialog>);
}
