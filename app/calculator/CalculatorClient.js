'use client';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { INDIAN_STATES, CONSUMER_TYPES } from '@/lib/constants/india';
import { Loading, Sk } from '@/components/ui/Skeleton';
import { Stat, StatLoading } from '@/components/ui/Stat';
import { track } from '@/lib/analytics';

const F = ({ l, n, children }) => <div className="field"><label htmlFor={n}>{l}</label>{children}</div>;
const fmt = n => '₹' + Math.round(n || 0).toLocaleString('en-IN');
const bucket = n => (n < 100000 ? '<1L' : n < 300000 ? '1-3L' : n < 600000 ? '3-6L' : '6L+');

const STATS = 'grid grid-cols-2 gap-3 sm:gap-5';

function PlanLoading() {
  return (<Loading label="Calculating your plan…">
    <div className={STATS}>{[0, 1, 2, 3].map((i) => <StatLoading key={i} />)}</div>
    <div className="card static mt-3 sm:mt-5">
      <Sk className="mb-3 mt-1 h-4 w-28" />
      {[0, 1, 2, 3, 4].map((i) => <div key={i} className="flex justify-between border-t border-line py-[15px] first-of-type:border-t-0"><Sk className="h-3.5 w-16" /><Sk className="h-3.5 w-12" /><Sk className="h-3.5 w-20" /></div>)}
    </div>
    <Sk className="mt-5 h-[46px] w-full sm:w-[230px]" />
  </Loading>);
}

function Plan({ c }) {
  return (<>
    <div className={STATS}>
      <Stat className="" style={{ '--c': 'var(--volt)' }} label="Recommended system" value={`${c.recommendedKw} kW`} tone="text-volt" note={`${c.panels} panels · ${c.roofUsed} sq ft`} />
      <Stat className="" style={{ '--c': 'var(--cyan)' }} label="Net cost after subsidy" value={fmt(c.netCost)} tone="text-cyan" note={`Subsidy: ${fmt(c.centralSubsidy + c.stateSubsidy)}`} />
      <Stat className="" label="Annual savings" value={fmt(c.annualSavings)} note={`Payback in ${c.paybackYears} yrs`} />
      <Stat className="" label="25-year savings" value={fmt(c.twentyFiveYearSavings)} note={`${c.treesSaved} trees’ worth of CO₂ / yr`} />
    </div>
    <div className="card static mt-3 sm:mt-5">
      <h3 className="mb-2.5 text-base">EMI options</h3>
      <div className="overflow-x-auto"><table className="data"><thead><tr><th>Tenure</th><th>Rate (p.a.)</th><th>Monthly EMI</th></tr></thead>
        <tbody>{c.emiPlans.map(p => <tr key={p.tenure}><td>{p.tenure}</td><td>{p.rate}</td><td className="font-bold">{fmt(p.emi)}</td></tr>)}</tbody></table></div>
      <p className="hint mt-3">Indicative reducing-balance EMI on the net cost; actual lender rates and terms vary.</p>
    </div>
    <Link href="/book?service=Solar%20installation" onClick={() => track('calculator_book_click', { kw: c.recommendedKw })} className="btn mt-5 max-sm:w-full">Book a survey for this plan</Link>
  </>);
}

export default function CalculatorClient() {
  const [input, setInput] = useState({ state: 'Odisha', consumerType: 'Residential', monthlyUnits: 350, monthlyBill: 3200, roofArea: 400, shadowPct: 5 });
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const started = useRef(false);
  const plan = useRef(null);
  const problem = useRef(null);

  // "Started" = first edit OR first submit (people who accept the defaults and just press Calculate used to be invisible in the funnel).
  const markStarted = () => { if (!started.current) { started.current = true; track('calculator_started'); } };
  const set = (k, v) => { markStarted(); setInput(p => ({ ...p, [k]: v })); };
  // Up to laptops the plan is below the form, off the screen: go there once it is drawn, and back to the message if it fails.
  const show = (ref, block) => { if (matchMedia('(max-width:1023.98px)').matches) requestAnimationFrame(() => ref.current?.scrollIntoView({ block })); };

  async function submit(e) {
    e.preventDefault(); if (busy) return;
    markStarted(); setBusy(true); setErr(null); show(plan, 'start');
    try {
      const res = await fetch('/api/recommend', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not calculate your plan.');
      setResult(data);
      track('calculator_completed', { kw: data.calc.recommendedKw, state: input.state, type: input.consumerType, net_cost: bucket(data.calc.netCost), payback: data.calc.paybackYears });
    } catch (e2) { setErr(e2.message === 'Failed to fetch' ? 'We could not reach the server. Check your connection and try again.' : e2.message); show(problem, 'center'); track('calculator_failed'); }
    finally { setBusy(false); }
  }

  const c = result?.calc;
  return (<main id="main" tabIndex={-1}><section className="page-top"><div className="wrap">
    <div className="eyebrow">PM Surya Ghar Yojana</div>
    <h1 className="title">Your solar plan in 60 seconds</h1>
    <p className="lead mb-6 sm:mb-[34px]">Fill in your usage from your electricity bill. We size your system, apply the central and state subsidy, and project your savings. Figures are estimates, not a quotation.</p>
    <div className="grid gap-5 sm:gap-8 lg:grid-cols-5">
      <form onSubmit={submit} className="card static h-fit lg:col-span-2">
        <F l="State" n="state"><select id="state" value={input.state} onChange={e => set('state', e.target.value)}>{INDIAN_STATES.map(s => <option key={s}>{s}</option>)}</select></F>
        <F l="Consumer type" n="consumerType"><select id="consumerType" value={input.consumerType} onChange={e => set('consumerType', e.target.value)}>{CONSUMER_TYPES.map(s => <option key={s}>{s}</option>)}</select></F>
        <F l="Average monthly units (kWh)" n="monthlyUnits"><input id="monthlyUnits" type="number" inputMode="decimal" min="0" max="100000" value={input.monthlyUnits} onChange={e => set('monthlyUnits', e.target.value)} required /></F>
        <F l="Average monthly bill (₹)" n="monthlyBill"><input id="monthlyBill" type="number" inputMode="decimal" min="0" max="10000000" value={input.monthlyBill} onChange={e => set('monthlyBill', e.target.value)} required /></F>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-1 lg:gap-0">
          <F l="Roof area (sq ft)" n="roofArea"><input id="roofArea" type="number" inputMode="decimal" min="0" max="1000000" value={input.roofArea} onChange={e => set('roofArea', e.target.value)} /></F>
          <F l="Roof shading (%)" n="shadowPct"><input id="shadowPct" type="number" inputMode="decimal" min="0" max="50" value={input.shadowPct} onChange={e => set('shadowPct', e.target.value)} /></F>
        </div>
        <button className="btn w-full" disabled={busy}>{busy ? 'Calculating…' : 'Calculate my plan'}</button>
        <div ref={problem} aria-live="polite">{err && <p role="alert" className="msg bad">{err}</p>}</div>
      </form>

      <div ref={plan} className="min-w-0 scroll-mt-[calc(var(--nav)+16px)] lg:col-span-3" aria-live="polite">
        {/* calculated again: the plan on screen stays, a shade darker, until the new one is here */}
        {c ? <div className={`transition-opacity ${busy ? 'opacity-50' : ''}`}><Plan c={c} /></div>
          : busy ? <PlanLoading />
          : <div className="card static"><p className="hint">Your system size, subsidy and savings will appear here once you calculate.</p></div>}
      </div>
    </div>
  </div></section></main>);
}
