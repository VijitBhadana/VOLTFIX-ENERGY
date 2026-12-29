'use client';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { INDIAN_STATES, CONSUMER_TYPES } from '@/lib/constants/india';
import { track } from '@/lib/analytics';

const F = ({ l, n, children }) => <div className="field"><label htmlFor={n}>{l}</label>{children}</div>;
const fmt = n => '₹' + Math.round(n || 0).toLocaleString('en-IN');
const bucket = n => (n < 100000 ? '<1L' : n < 300000 ? '1-3L' : n < 600000 ? '3-6L' : '6L+');

export default function CalculatorClient() {
  const [input, setInput] = useState({ state: 'Odisha', consumerType: 'Residential', monthlyUnits: 350, monthlyBill: 3200, roofArea: 400, shadowPct: 5 });
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const started = useRef(false);

  // "Started" = first edit OR first submit (people who accept the defaults and just press Calculate used to be invisible in the funnel).
  const markStarted = () => { if (!started.current) { started.current = true; track('calculator_started'); } };
  const set = (k, v) => { markStarted(); setInput(p => ({ ...p, [k]: v })); };

  async function submit(e) {
    e.preventDefault(); markStarted(); setBusy(true); setErr(null);
    try {
      const res = await fetch('/api/recommend', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not calculate your plan.');
      setResult(data);
      track('calculator_completed', { kw: data.calc.recommendedKw, state: input.state, type: input.consumerType, net_cost: bucket(data.calc.netCost), payback: data.calc.paybackYears });
    } catch (e2) { setErr(e2.message === 'Failed to fetch' ? 'We could not reach the server. Check your connection and try again.' : e2.message); track('calculator_failed'); }
    finally { setBusy(false); }
  }

  const c = result?.calc;
  return (<main id="main" tabIndex={-1}><section className="page-top"><div className="wrap">
    <div className="eyebrow">PM Surya Ghar Yojana</div>
    <h1 className="title">Your solar plan in 60 seconds</h1>
    <p className="lead" style={{ marginBottom: 34 }}>Fill in your usage from your electricity bill. We size your system, apply the central and state subsidy, and project your savings. Figures are estimates, not a quotation.</p>
    <div className="grid gap-8 lg:grid-cols-5">
      <form onSubmit={submit} className="card static lg:col-span-2" style={{ height: 'fit-content' }}>
        <F l="State" n="state"><select id="state" value={input.state} onChange={e => set('state', e.target.value)}>{INDIAN_STATES.map(s => <option key={s}>{s}</option>)}</select></F>
        <F l="Consumer type" n="consumerType"><select id="consumerType" value={input.consumerType} onChange={e => set('consumerType', e.target.value)}>{CONSUMER_TYPES.map(s => <option key={s}>{s}</option>)}</select></F>
        <F l="Average monthly units (kWh)" n="monthlyUnits"><input id="monthlyUnits" type="number" inputMode="decimal" min="0" max="100000" value={input.monthlyUnits} onChange={e => set('monthlyUnits', e.target.value)} required /></F>
        <F l="Average monthly bill (₹)" n="monthlyBill"><input id="monthlyBill" type="number" inputMode="decimal" min="0" max="10000000" value={input.monthlyBill} onChange={e => set('monthlyBill', e.target.value)} required /></F>
        <F l="Usable roof area (sq ft)" n="roofArea"><input id="roofArea" type="number" inputMode="decimal" min="0" max="1000000" value={input.roofArea} onChange={e => set('roofArea', e.target.value)} /></F>
        <F l="Roof shading (%)" n="shadowPct"><input id="shadowPct" type="number" inputMode="decimal" min="0" max="50" value={input.shadowPct} onChange={e => set('shadowPct', e.target.value)} /></F>
        <button className="btn w-full" disabled={busy}>{busy ? 'Calculating…' : 'Calculate my plan'}</button>
        <div aria-live="polite">{err && <p role="alert" className="msg bad">{err}</p>}</div>
      </form>

      <div className="lg:col-span-3" aria-live="polite">
        {!c ? <div className="card static"><p className="hint">Your system size, subsidy and savings will appear here once you calculate.</p></div> : (<>
          <div className="grid-auto">
            <div className="card" style={{ '--c': 'var(--volt)' }}><div className="text-xs text-tx2">Recommended system</div><div className="font-display text-[26px] font-extrabold text-volt">{c.recommendedKw} kW</div><p className="hint">{c.panels} panels · {c.roofUsed} sq ft</p></div>
            <div className="card" style={{ '--c': 'var(--cyan)' }}><div className="text-xs text-tx2">Net cost after subsidy</div><div className="font-display text-[26px] font-extrabold text-cyan">{fmt(c.netCost)}</div><p className="hint">Subsidy: {fmt(c.centralSubsidy + c.stateSubsidy)}</p></div>
            <div className="card"><div className="text-xs text-tx2">Annual savings</div><div className="font-display text-[26px] font-extrabold">{fmt(c.annualSavings)}</div><p className="hint">Payback in {c.paybackYears} yrs</p></div>
            <div className="card"><div className="text-xs text-tx2">25-year savings</div><div className="font-display text-[26px] font-extrabold">{fmt(c.twentyFiveYearSavings)}</div><p className="hint">{c.treesSaved} trees' worth of CO₂ / yr</p></div>
          </div>
          <div className="card static mt-5">
            <h3 className="mb-2.5 text-base">EMI options</h3>
            <div className="overflow-x-auto"><table className="data"><thead><tr><th>Tenure</th><th>Rate (p.a.)</th><th>Monthly EMI</th></tr></thead>
              <tbody>{c.emiPlans.map(p => <tr key={p.tenure}><td>{p.tenure}</td><td>{p.rate}</td><td className="font-bold">{fmt(p.emi)}</td></tr>)}</tbody></table></div>
            <p className="hint mt-3">Indicative reducing-balance EMI on the net cost; actual lender rates and terms vary.</p>
          </div>
          <Link href="/book?service=Solar%20installation" onClick={() => track('calculator_book_click', { kw: c.recommendedKw })} className="btn mt-5">Book a survey for this plan</Link>
        </>)}
      </div>
    </div>
  </div></section></main>);
}
