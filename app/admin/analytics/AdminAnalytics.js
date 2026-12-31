'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Loading, Sk } from '@/components/ui/Skeleton';
import { Stat, StatLoading } from '@/components/ui/Stat';
import { useSession } from '@/lib/auth';

const pct = (v) => (v == null ? '–' : v + '%');
const STATS = 'grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4';
const TABLES = 'grid gap-4 sm:gap-6 lg:grid-cols-2';
const RATING = { good: 'text-volt', 'needs-improvement': 'text-[#e6b84a]', poor: 'text-[var(--bad)]' };

function Table({ title, head, rows }) {
  return (<div className="card static min-w-0"><h2 className="mb-3 text-base">{title}</h2>
    {rows.length === 0 ? <p className="hint">No data in this window yet.</p> :
      <div className="overflow-x-auto"><table className="data"><thead><tr>{head.map(h => <th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody></table></div>}
  </div>);
}

function ReportLoading() {
  return (<Loading label="Loading analytics…" className="grid gap-4 sm:gap-6">
    <div className={STATS}>{[0, 1, 2, 3].map((i) => <StatLoading key={i} note={false} />)}</div>
    <div className={TABLES}>{[0, 1, 2, 3].map((i) => (
      <div key={i} className="card static min-w-0"><Sk className="mb-4 mt-1 h-4 w-36" />{[0, 1, 2, 3, 4].map((j) => <div key={j} className="flex justify-between gap-4 border-t border-line py-[15px]"><Sk className="h-3.5 w-28" /><Sk className="h-3.5 w-10" /><Sk className="h-3.5 w-10" /></div>)}</div>
    ))}</div>
  </Loading>);
}

// Signed in to the admin panel: nothing to type. Otherwise ADMIN_TOKEN, which is held in memory only (never localStorage) and sent as a Bearer header to /api/analytics/summary.
export default function AdminAnalytics() {
  const [token, setToken] = useState(''); const [days, setDays] = useState(7);
  const [data, setData] = useState(null); const [err, setErr] = useState(null); const [busy, setBusy] = useState(false);

  const { admin } = useSession();
  useEffect(() => { if (admin) load(); }, [admin]); // eslint-disable-line react-hooks/exhaustive-deps

  async function load(e, d = days) {
    e?.preventDefault(); setBusy(true); setErr(null);
    try {
      const res = await fetch(`/api/analytics/summary?days=${d}`, { headers: admin ? {} : { Authorization: `Bearer ${token.trim()}` }, cache: 'no-store' });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(res.status === 401 ? 'Wrong token.' : j.error || 'Could not load analytics.');
      setData(j);
    } catch (e2) { setErr(e2.message); setData(null); } finally { setBusy(false); }
  }

  const t = data?.totals;
  return (<main id="main" tabIndex={-1}><section className="page-top"><div className="wrap">
    {admin ? <Link href="/admin" className="eyebrow">← Admin panel</Link> : <div className="eyebrow">Admin</div>}<h1 className="title">Site analytics</h1>
    <form onSubmit={load} className="mb-8 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3 sm:flex">
      {!admin && <div className="field !mb-0 max-sm:col-span-2 sm:flex-1"><label htmlFor="tok">Admin token</label><input id="tok" type="password" autoComplete="off" required value={token} onChange={e => setToken(e.target.value)} /></div>}
      <div className="field !mb-0 sm:w-[140px]"><label htmlFor="days">Window</label><select id="days" value={days} onChange={e => { const d = Number(e.target.value); setDays(d); if (data) load(null, d); }}>{[1, 7, 30, 90].map(d => <option key={d} value={d}>{d} day{d > 1 ? 's' : ''}</option>)}</select></div>
      <button className="btn min-h-[51px]" disabled={busy}>{busy ? 'Loading…' : 'Load'}</button>
    </form>
    <div aria-live="polite">{err && <p role="alert" className="msg bad mb-6">{err}</p>}</div>
    {busy && !data && <ReportLoading />}
    {/* another window: the figures on screen stay, a shade darker, until the new ones are here */}
    {data && (<div className={`grid gap-4 transition-opacity sm:gap-6 ${busy ? 'opacity-50' : ''}`} aria-busy={busy}>
      {data.truncated && <p className="msg bad">Showing the newest 100,000 events only — shorten the window for exact numbers.</p>}
      <div className={STATS}>
        {[['Sessions', t.sessions], ['Page views', t.pageviews], ['Leads', t.leads], ['Session → lead', pct(data.conversion.sessionToLeadPct)]].map(([l, v]) => <Stat key={l} label={l} value={v} tone="text-volt" />)}
      </div>
      <div className={TABLES}>
        {Object.entries(data.funnels).map(([k, steps]) => <Table key={k} title={`Funnel: ${k}`} head={['Step', 'Sessions', 'vs previous', 'vs top']} rows={steps.map(s => [s.step.replace(/_/g, '_\u200b'), s.sessions, pct(s.fromPrevious), pct(s.fromTop)])} />)}
        <Table title="Core Web Vitals (p75)" head={['Metric', 'p75', 'Samples', 'Rating']} rows={Object.entries(data.webVitalsP75).map(([m, v]) => [m, m === 'CLS' ? (v.p75 / 1000).toFixed(3) : v.p75 + ' ms', v.samples, <span key={m} className={RATING[v.rating]}>{v.rating}</span>])} />
        <Table title="Top pages" head={['Path', 'Views']} rows={data.topPages.map(p => [p.path, p.views])} />
        <Table title="Traffic sources" head={['Source / medium', 'Sessions']} rows={data.trafficSources.map(s => [s.source, s.sessions])} />
        <Table title="Top services booked" head={['Service', 'Leads']} rows={data.topServices.map(s => [s.service, s.leads])} />
        <Table title="Devices" head={['Device', 'Sessions']} rows={Object.entries(data.devices)} />
        <Table title="Daily" head={['Date', 'Page views', 'Sessions', 'Leads']} rows={data.daily.map(d => [d.date, d.pageviews, d.sessions, d.leads])} />
        <Table title="JavaScript errors" head={['Message', 'Count']} rows={data.topErrors.map(e => [e.message, e.count])} />
      </div>
    </div>)}
  </div></section></main>);
}
