'use client';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { companies } from '@/lib/data';
import { track } from '@/lib/analytics';

const sorts = { price: (a, b) => a.pricePerKw - b.pricePerKw, rating: (a, b) => b.rating - a.rating, warranty: (a, b) => b.warranty - a.warranty };
const inr = (n) => '₹' + n.toLocaleString('en-IN');
const rows = [['Price per kW', c => inr(c.pricePerKw)], ['Warranty', c => c.warranty + ' yrs'], ['Rating', c => c.rating + ' / 5'], ['Panel efficiency', c => c.efficiency + '%'], ['PM Surya Ghar subsidy', c => c.subsidy ? 'Eligible' : 'Not offered'], ['5 kW system (before subsidy)', c => inr(c.pricePerKw * 5)]];
const MOST = 3;

// On phones the name of a feature gets a line of its own above the values, so three installers fit side by side without
// scrolling sideways. The roles are written out because a table laid out as a grid loses them.
const LINE = 'max-sm:grid max-sm:grid-cols-[repeat(var(--n),minmax(0,1fr))]';
function Comparison({ picked }) {
  return (<div id="comparison" className="mt-6 scroll-mt-[calc(var(--nav)+16px)] sm:mt-10"><table role="table" className="w-full border border-line text-left max-sm:block" style={{ '--n': picked.length }}><caption className="sr-only-x">Installer comparison</caption>
    <thead role="rowgroup" className="max-sm:block"><tr role="row" className={LINE}><td role="cell" className="p-3 max-sm:hidden"><span className="sr-only-x">Feature</span></td>{picked.map(c => <th role="columnheader" scope="col" key={c.slug} className="p-3 font-display text-[14px] leading-tight sm:text-base sm:uppercase" style={{ color: c.color }}>{c.name}</th>)}</tr></thead>
    <tbody role="rowgroup" className="max-sm:block">{rows.map(([l, f]) => <tr role="row" key={l} className={`border-t border-line ${LINE}`}><th role="rowheader" scope="row" className="p-3 text-left font-medium text-tx2 max-sm:col-span-full max-sm:pb-0 max-sm:text-[13px]">{l}</th>{picked.map(c => <td role="cell" key={c.slug} className="p-3 font-bold max-sm:pt-0.5 max-sm:text-[15px]">{f(c)}</td>)}</tr>)}</tbody></table></div>);
}

export default function CompanyGrid({ limit, compare = false }) {
  const [sort, setSort] = useState('price');
  const [sel, setSel] = useState([]);
  const viewed = useRef(false);
  const list = useMemo(() => [...companies].sort(sorts[sort]).slice(0, limit || 99), [sort, limit]);
  const picked = companies.filter(c => sel.includes(c.slug));
  const n = picked.length;

  const toggle = (s) => {
    setSel(p => p.includes(s) ? p.filter(x => x !== s) : p.length < MOST ? [...p, s] : p);
    track('compare_select', { company: s });
  };
  const changeSort = (k) => { if (k !== sort) { setSort(k); track('compare_sort', { by: k }); } };
  useEffect(() => { if (n >= 2 && !viewed.current) { viewed.current = true; track('compare_table_viewed', { count: n }); } }, [n]);

  return (<div>
    {compare && <div className="mb-5 flex flex-wrap items-center gap-2 sm:mb-6" role="group" aria-label="Sort installers by"><span className="tag border-0 !pl-0 max-sm:w-full max-sm:!pb-0">Sort by</span>{Object.keys(sorts).map(k => <button key={k} type="button" aria-pressed={sort === k} onClick={() => changeSort(k)} className={`btn btn-sm capitalize max-sm:flex-1 ${sort === k ? 'is-active' : 'btn-ghost'}`}>{k}</button>)}</div>}
    <div className="grid-auto max-sm:!gap-3">{list.map(c => {
      const on = sel.includes(c.slug), full = !on && n >= MOST;
      return (<div key={c.slug} className="card" style={{ '--c': c.color }}>
        <div className="flex flex-wrap items-center justify-between gap-2 sm:flex-col sm:flex-nowrap sm:items-start sm:gap-4"><h3 className="text-xl">{c.name}</h3><span className="tag sm:order-first" style={{ borderColor: c.color }}>{c.tag}</span></div>
        <div className="mt-2 text-[26px] font-extrabold sm:mt-3 sm:text-3xl" style={{ color: c.color }}>{inr(c.pricePerKw)}<span className="text-sm text-tx2"> / kW</span></div>
        <p className="mt-1 text-sm text-tx2 sm:mt-2">{c.warranty}-year warranty · {c.efficiency}% efficiency · {c.rating}★{c.subsidy ? ' · Subsidy eligible' : ''}</p>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 sm:mt-5 sm:justify-start">
          <Link href={`/book?company=${c.slug}`} onClick={() => track('quote_click', { company: c.slug, where: compare ? 'compare' : 'home' })} className="btn btn-sm" style={{ borderColor: c.color }} aria-label={`Get a quote from ${c.name}`}>Get a quote</Link>
          {compare && <label className={`flex min-h-[44px] items-center gap-2 text-sm font-semibold ${full ? 'text-tx3' : 'cursor-pointer'}`}><input type="checkbox" className="h-5 w-5 accent-[#1f8a46]" checked={on} disabled={full} onChange={() => toggle(c.slug)} aria-label={`Compare ${c.name}`}/>Compare</label>}
        </div>
      </div>);
    })}</div>
    {/* Below the last card. While that is off the screen, on phones and tablets, it waits at the bottom edge with what has been picked. */}
    {compare && <div className={`mt-5 flex min-h-[44px] flex-wrap items-center gap-x-4 gap-y-2 sm:mt-8 ${n ? 'rounded-xl border border-line bg-surface px-4 py-2.5 max-lg:sticky max-lg:bottom-3 max-lg:z-20 max-lg:border-[#2f5a40] max-lg:shadow-[0_16px_40px_-8px_rgba(0,0,0,.9)]' : ''}`}>
      <p role="status" className={n ? 'mr-auto text-[15px] font-semibold text-white' : 'text-tx2'}>{n === 0 ? 'Tick two or three companies to compare them side by side.' : n === 1 ? 'One picked. Tick one more.' : `${n} picked`}</p>
      {n > 0 && <button type="button" className="link-btn min-w-[44px] text-[14.5px]" onClick={() => setSel([])}>Clear</button>}
      {n > 1 && <a href="#comparison" className="btn btn-sm">Compare</a>}
    </div>}
    {compare && n > 1 && <Comparison picked={picked} />}
  </div>);
}
