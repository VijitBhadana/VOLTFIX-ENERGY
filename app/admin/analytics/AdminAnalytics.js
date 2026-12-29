'use client';
import { useState } from 'react';

const pct = (v) => (v == null ? '–' : v + '%');
const RATING = { good: 'text-volt', 'needs-improvement': 'text-[#e6b84a]', poor: 'text-[var(--bad)]' };

function Table({ title, head, rows }) {
  return (<div className="card static"><h2 className="mb-3 text-base">{title}</h2>
    {rows.length === 0 ? <p className="hint">No data in this window yet.</p> :
      <div className="overflow-x-auto"><table className="data"><thead><tr>{head.map(h => <th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody></table></div>}
  </div>);
}

// The token is held in memory only (never localStorage) and sent as a Bearer header to /api/analytics/summary.
export default function AdminAnalytics() {
  const [token, setToken] = useState(''); const [days, setDays] = useState(7);
  const [data, setData] = useState(null); const [err, setErr] = useState(null); const [busy, setBusy] = useState(false);

  async function load(e, d = days) {
    e?.preventDefault(); setBusy(true); setErr(null);
    try {
      const res = await fetch(`/api/analytics/summary?days=${d}`, { headers: { Authorization: `Bearer ${token.trim()}` }, cache: 'no-store' });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(res.status === 401 ? 'Wrong token.' : j.error || 'Could not load analytics.');
      setData(j);
    } catch (e2) { setErr(e2.message); setData(null); } finally { setBusy(false); }
  }

  const t = data?.totals;
  return (<main id="main" tabIndex={-1}><section className="page-top"><div className="wrap">
    <div className="eyebrow">Admin</div><h1 className="title">Site analytics</h1>
    <form onSubmit={load} className="mb-8 flex flex-wrap items-end gap-3">
      <div className="field mb-0 min-w-[260px] flex-1"><label htmlFor="tok">Admin token</label><input id="tok" type="password" autoComplete="off" required value={token} onChange={e => setToken(e.target.value)} /></div>
      <div className="field mb-0"><label htmlFor="days">Window</label><select id="days" value={days} onChange={e => { const d = Number(e.target.value); setDays(d); if (data) load(null, d); }}>{[1, 7, 30, 90].map(d => <option key={d} value={d}>{d} day{d > 1 ? 's' : ''}</option>)}</select></div>
      <button className="btn" disabled={busy}>{busy ? 'Loading…' : 'Load'}</button>
    </form>
    <div aria-live="polite">{err && <p role="alert" className="msg bad mb-6">{err}</p>}</div>
    {data && (<div className="grid gap-6">
      {data.truncated && <p className="msg bad">Showing the newest 100,000 events only — shorten the window for exact numbers.</p>}
      <div className="grid-auto">
        {[['Sessions', t.sessions], ['Page views', t.pageviews], ['Leads', t.leads], ['Session → lead', pct(data.conversion.sessionToLeadPct)]].map(([l, v]) => <div key={l} className="card static"><div className="text-xs text-tx2">{l}</div><div className="font-display text-[26px] font-extrabold text-volt">{v}</div></div>)}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        {Object.entries(data.funnels).map(([k, steps]) => <Table key={k} title={`Funnel: ${k}`} head={['Step', 'Sessions', 'vs previous', 'vs top']} rows={steps.map(s => [s.step, s.sessions, pct(s.fromPrevious), pct(s.fromTop)])} />)}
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
