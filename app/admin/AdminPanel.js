'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BriefcaseBusiness, CalendarCheck, ClipboardList, Flag, History, LayoutDashboard, LogOut, Search, Users } from 'lucide-react';
import { Loading, Sk } from '@/components/ui/Skeleton';
import { Stat, StatLoading } from '@/components/ui/Stat';
import { Rating } from '@/components/ui/Stars';
import Switch from '@/components/ui/Switch';
import { logout, post, refreshSession, useSession } from '@/lib/auth';
import { when } from '@/lib/bookings';
import { useNews } from '@/lib/notifications';
import UserSheet from './UserSheet';
import { ApplicationDetails, BookingRow, Banned, ComplaintRow, Listing, mobile, stamp } from './parts';
import './admin.css';

const TABS = [
  ['overview', 'Overview', LayoutDashboard],
  ['buyers', 'Buyers', Users],
  ['professionals', 'Professionals', BriefcaseBusiness],
  ['bookings', 'Bookings', CalendarCheck],
  ['applications', 'Applications', ClipboardList],
  ['complaints', 'Complaints', Flag],
  ['activity', 'Activity', History],
];
const ACTIONS = { login: 'Admin logged in', login_failed: 'Wrong admin password', logout: 'Admin logged out', ban: 'Banned', unban: 'Ban removed', identity_view: 'Looked at Aadhaar details', approve: 'Approved application', reject: 'Turned down application', approval_mode: 'Changed approval', complaint_resolved: 'Resolved complaint' };

/** GET /api/admin/<path>: { data, err, busy, reload }. The last answer stays on screen while the next one loads. */
function useAdmin(path) {
  const [state, setState] = useState({ data: null, err: null, busy: true });
  const turn = useRef(0);
  const load = useCallback(async () => {
    const mine = ++turn.current;
    setState((s) => ({ ...s, busy: true }));
    const res = await fetch(`/api/admin/${path}`, { cache: 'no-store' }).catch(() => null);
    if (res?.status === 401) refreshSession(); // the sign-in has ended: AdminPanel then leads to the login
    const data = await res?.json().catch(() => null);
    if (mine !== turn.current) return; // a newer search is on its way
    setState(res?.ok && data ? { data, err: null, busy: false } : { data: null, err: data?.error || 'We could not reach the server. Please try again.', busy: false });
  }, [path]);
  useEffect(() => { load(); }, [load]);
  return { ...state, reload: load };
}

/** Asks again when `refresh` goes up (something was changed, or there is news). */
function useRefresh(refresh, reload) {
  const seen = useRef(refresh);
  useEffect(() => { if (seen.current !== refresh) { seen.current = refresh; reload(); } }, [refresh, reload]);
}

function Overview({ openUser, go, refresh }) {
  const { data, err, reload } = useAdmin('overview');
  useRefresh(refresh, reload);
  if (err) return <p role="alert" className="msg bad">{err}</p>;
  if (!data) return <Loading label="Loading the overview…" className="adm-stats">{[0, 1, 2, 3, 4].map((i) => <StatLoading key={i} />)}</Loading>;
  const t = data.totals;
  const Top = ({ title, rows, name }) => (<div className="card static min-w-0"><h2 className="mb-3 text-base">{title}</h2>
    {rows.length ? <ul className="adm-top">{rows.map((r) => <li key={r[name]}><span>{r[name]}</span><b>{r.n}</b></li>)}</ul> : <p className="hint">No bookings yet.</p>}</div>);
  return (<div className="grid gap-4 sm:gap-6">
    <div className="adm-stats">
      <Stat label="Buyers" value={t.buyers} tone="text-volt" note={`${t.signupsWeek} new accounts in 7 days`} />
      <Stat label="Professionals" value={t.pros} tone="text-volt" note={`${t.applicationsWaiting} waiting for approval`} />
      <Stat label="Bookings" value={t.bookings} tone="text-volt" note={`${t.bookingsWaiting} waiting, ${t.bookingsActive} accepted, ${t.bookingsDone} completed`} />
      <Stat label="Open complaints" value={t.complaintsOpen} tone={t.complaintsOpen ? 'text-[var(--bad)]' : 'text-volt'} note="From customers" />
      <Stat label="Banned" value={t.banned} tone={t.banned ? 'text-[var(--bad)]' : 'text-volt'} note={`${t.failedLoginsWeek} wrong admin passwords in 7 days`} />
    </div>
    <div className="card static min-w-0"><div className="mb-2 flex items-center justify-between gap-3"><h2 className="text-base">Latest bookings</h2><button type="button" className="link-btn" onClick={() => go('bookings')}>See all</button></div>
      {data.latest.length ? <ul className="adm-list">{data.latest.map((b) => <BookingRow key={b.id} b={b} openUser={openUser} />)}</ul> : <p className="hint">No bookings yet.</p>}</div>
    <div className="grid gap-4 sm:gap-6 lg:grid-cols-2"><Top title="Most booked services" rows={data.services} name="service" /><Top title="Cities" rows={data.cities} name="city" /></div>
    <p><Link href="/admin/analytics" className="text-link">Website analytics</Link></p>
  </div>);
}

/** A searchable list with pages. `path`: what to ask, without q and page. */
function List({ path, search, empty, filter, row, refresh }) {
  const [text, setText] = useState(''); const [q, setQ] = useState(''); const [page, setPage] = useState(1);
  useEffect(() => { const t = setTimeout(() => { setQ(text.trim()); setPage(1); }, 300); return () => clearTimeout(t); }, [text]);
  const [name, query = ''] = path.split('?');
  useEffect(() => { setPage(1); }, [path]);
  const { data, err, busy, reload } = useAdmin(`${name}?${new URLSearchParams({ ...Object.fromEntries(new URLSearchParams(query)), q, page })}`);
  useRefresh(refresh, reload);

  return (<div>
    {(search || filter) && <div className="adm-tools">
      {search && <label className="search-box adm-search"><Search size={18} aria-hidden="true" /><span className="sr-only-x">{search}</span><input type="search" value={text} maxLength={100} placeholder={search} onChange={(e) => setText(e.target.value)} /></label>}
      {filter}
    </div>}
    <div className="card static" aria-busy={busy}>
      {err ? <p role="alert" className="msg bad !mt-0">{err}</p>
        : !data ? <Loading label="Loading…">{[0, 1, 2, 3, 4].map((i) => <div key={i} className="adm-row"><Sk className="h-4 w-44" /><Sk className="h-3.5 w-64 max-w-full" /></div>)}</Loading>
          : <>
            <p className="hint mb-1" role="status">{data.total} {data.total === 1 ? 'result' : 'results'}</p>
            {data.rows.length ? <ul className={`adm-list transition-opacity ${busy ? 'opacity-50' : ''}`}>{data.rows.map(row)}</ul> : <p className="hint py-4">{q ? `Nothing found for “${q}”.` : empty}</p>}
            {data.pages > 1 && <nav className="adm-pages" aria-label="Pages">
              <button type="button" className="btn btn-ghost btn-sm" disabled={busy || page <= 1} onClick={() => setPage(page - 1)}>Back</button>
              <span>Page {data.page} of {data.pages}</span>
              <button type="button" className="btn btn-ghost btn-sm" disabled={busy || page >= data.pages} onClick={() => setPage(page + 1)}>Next</button>
            </nav>}
          </>}
    </div>
  </div>);
}

/** Chips that narrow a list: [[value, label], …]. */
const Filter = ({ options, value, onChange }) => (<div className="adm-filter" role="group" aria-label="Show">{options.map(([v, l]) => <button key={l} type="button" className="chip" aria-current={value === v} onClick={() => onChange(v)}>{l}</button>)}</div>);

function Applications({ openUser, refresh, onChanged }) {
  const { data: settings, reload } = useAdmin('settings');
  const [status, setStatus] = useState(''); const [busy, setBusy] = useState(false); const [err, setErr] = useState(null);
  const act = async (path, body) => {
    setBusy(true); setErr(null);
    const r = await post(`/api/admin/${path}`, body);
    if (r.ok) { await reload(); onChanged(); } else setErr(r.data.error);
    setBusy(false);
  };
  const auto = settings?.approval === 'auto';
  return (<div>
    <div className="card static mb-4">{settings ? <Switch on={auto} disabled={busy} onChange={(on) => act('settings', { approval: on ? 'auto' : 'manual' })} label={`Approve new applications: ${auto ? 'automatic' : 'manual'}`}
      note={auto ? 'Whoever sends the form is listed at once and gets requests. Applications that were already waiting still need your approval below.' : 'You read every application below and approve it. Until then the professional gets no requests.'} /> : <Loading><Sk className="h-11 w-full" /></Loading>}
      {err && <p role="alert" className="msg bad">{err}</p>}</div>
    <List path={`applications${status ? `?status=${status}` : ''}`} refresh={refresh} search="Name, mobile, city or service" empty="No applications here."
      filter={<Filter value={status} onChange={setStatus} options={[['', 'All'], ['new', 'Waiting'], ['approved', 'Listed'], ['rejected', 'Turned down']]} />}
      row={(a) => (<li key={a.id} className="adm-row">
        {a.userId ? <button type="button" className="adm-open" onClick={() => openUser(a.userId)}>{a.name}</button> : <span className="font-medium text-white">{a.name}</span>}
        {a.banned ? <Banned /> : <Listing status={a.status} />}
        <ApplicationDetails a={a} />
        <span className="adm-sub"><span>{a.email}</span><span>{mobile(a.phone)}</span><span>{when(a.createdAt)}</span>{!a.userId && <span>No account</span>}</span>
        {a.userId && !a.banned && <span className="col-span-2 mt-2 flex flex-wrap gap-3">
          {a.status !== 'approved' && <button type="button" className="btn btn-sm" disabled={busy} onClick={() => act(`applications/${a.id}/review`, { approve: true })}>Approve</button>}
          {a.status !== 'rejected' && <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={() => act(`applications/${a.id}/review`, { approve: false })}>{a.status === 'approved' ? 'Take off the list' : 'Turn down'}</button>}</span>}
      </li>)} />
  </div>);
}

function Bookings({ openUser, refresh }) {
  const [status, setStatus] = useState('');
  return <List path={`bookings${status ? `?status=${status}` : ''}`} refresh={refresh} search="Reference, name, mobile, city or service" empty="No bookings here."
    filter={<Filter value={status} onChange={setStatus} options={[['', 'All'], ['new', 'Waiting'], ['accepted', 'Confirmed'], ['arrived', 'Started'], ['completed', 'Completed'], ['cancelled', 'Cancelled']]} />}
    row={(b) => <BookingRow key={b.id} b={b} openUser={openUser} />} />;
}

function Complaints({ openUser, refresh, onChanged }) {
  const [status, setStatus] = useState(''); const [err, setErr] = useState(null);
  const resolve = async (id) => { const r = await post(`/api/admin/complaints/${id}/resolve`); setErr(r.ok ? null : r.data.error); if (r.ok) onChanged(); };
  return (<>{err && <p role="alert" className="msg bad !mt-0 mb-4">{err}</p>}
    <List path={`complaints${status ? `?status=${status}` : ''}`} refresh={refresh} search="Name, reference, service or text" empty="No complaints."
      filter={<Filter value={status} onChange={setStatus} options={[['', 'All'], ['open', 'Open'], ['resolved', 'Resolved']]} />}
      row={(c) => <ComplaintRow key={c.id} c={c} openUser={openUser} onResolve={resolve} />} /></>);
}

function People({ role, openUser, refresh }) {
  const [status, setStatus] = useState('');
  const pro = role === 'pro';
  return <List key={role} path={`users?role=${role}${status ? `&status=${status}` : ''}`} refresh={refresh} search="Name, email or mobile"
    empty={status === 'banned' ? 'Nobody is banned.' : pro ? 'No professionals yet.' : 'No buyers yet.'}
    filter={<Filter value={status} onChange={setStatus} options={[['', 'All'], ['active', 'Active'], ['banned', 'Banned']]} />}
    row={(u) => (<li key={u.id} className="adm-row">
      <button type="button" className="adm-open" onClick={() => openUser(u.id)}>{u.name}</button>
      {u.bannedAt ? <Banned /> : pro ? <Listing status={u.listing} /> : <span className="tag">{`${u.bookings} booking${u.bookings === 1 ? '' : 's'}`}</span>}
      <span className="adm-sub"><span>{u.email}</span><span>{mobile(u.phone)}</span>{pro && u.city && <><span>{u.city}</span><span>{u.services} service{u.services === 1 ? '' : 's'}</span><span>{u.jobsDone} job{u.jobsDone === 1 ? '' : 's'} done</span></>}{u.stars && <Rating stars={u.stars} />}{u.complaints > 0 && <span className="text-[var(--bad)]">{u.complaints} complaint{u.complaints === 1 ? '' : 's'}</span>}<span>Joined {when(u.createdAt)}</span></span>
      {u.bannedAt && u.banReason && <span className="adm-sub">Reason: {u.banReason}</span>}
    </li>)} />;
}

export default function AdminPanel() {
  const { status, admin } = useSession();
  const router = useRouter();
  const [tab, setTab] = useState('overview');
  const [person, setPerson] = useState(null);
  const [refresh, setRefresh] = useState(0); // goes up after a change or with news, so the lists show it
  const [leaving, setLeaving] = useState(false);
  const changed = useCallback(() => setRefresh((n) => n + 1), []);
  useNews(changed);

  useEffect(() => { if (status !== 'loading' && !admin && !leaving) router.replace('/login'); }, [status, admin, leaving, router]);
  // The open tab is in the address (#buyers), so reloading and Back keep it.
  useEffect(() => {
    const read = () => { const h = location.hash.slice(1); setTab(TABS.some(([k]) => k === h) ? h : 'overview'); };
    read();
    window.addEventListener('popstate', read);
    return () => window.removeEventListener('popstate', read);
  }, []);
  // On a phone the row of tabs is wider than the screen: bring the open one into view.
  const tabs = useRef(null);
  useEffect(() => {
    const row = tabs.current, on = row?.querySelector('[aria-current="true"]');
    if (on) row.scrollTo({ left: on.offsetLeft - row.offsetLeft - (row.clientWidth - on.offsetWidth) / 2, behavior: 'smooth' });
  }, [tab, admin]);
  const go = (k) => { setTab(k); window.history.pushState(null, '', `#${k}`); };

  return (<main id="main" tabIndex={-1}><section className="page-top pb-20"><div className="wrap">
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
      <div><span className="eyebrow">VoltFix Energy</span><h1 className="title">Admin panel</h1></div>
      <button type="button" className="btn btn-ghost btn-sm mb-3" disabled={leaving} onClick={() => { setLeaving(true); logout(); }}><LogOut size={16} aria-hidden="true" /> Log out</button>
    </div>
    {!admin ? <Loading label="Checking your sign-in…" className="adm-stats mt-4">{[0, 1, 2, 3].map((i) => <StatLoading key={i} />)}</Loading> : <>
      <nav ref={tabs} aria-label="Admin sections" className="chip-row mb-5 mt-2">{TABS.map(([k, l, Icon]) => <button key={k} type="button" className="chip" aria-current={tab === k} onClick={() => go(k)}><Icon size={16} aria-hidden="true" /> {l}</button>)}</nav>
      {tab === 'overview' && <Overview refresh={refresh} openUser={setPerson} go={go} />}
      {tab === 'buyers' && <People role="customer" openUser={setPerson} refresh={refresh} />}
      {tab === 'professionals' && <People role="pro" openUser={setPerson} refresh={refresh} />}
      {tab === 'bookings' && <Bookings openUser={setPerson} refresh={refresh} />}
      {tab === 'applications' && <Applications openUser={setPerson} refresh={refresh} onChanged={changed} />}
      {tab === 'complaints' && <Complaints openUser={setPerson} refresh={refresh} onChanged={changed} />}
      {tab === 'activity' && <List path="log" refresh={refresh} empty="Nothing here yet." row={(l) => (
        <li key={l.id} className="adm-row">
          <span className={`font-medium ${l.action === 'login_failed' || l.action === 'ban' ? 'text-[var(--bad)]' : 'text-white'}`}>{ACTIONS[l.action] || l.action}</span>
          <span className="text-[13.5px] text-tx2">{stamp(l.createdAt)}</span>
          <span className="adm-sub">{l.userId && <button type="button" className="text-link" onClick={() => setPerson(l.userId)}>{l.name}</button>}{l.detail && <span>{l.detail}</span>}{l.ip && <span>From {l.ip}</span>}</span>
        </li>)} />}
    </>}
    <UserSheet id={admin ? person : null} onClose={() => setPerson(null)} onChanged={changed} />
  </div></section></main>);
}
