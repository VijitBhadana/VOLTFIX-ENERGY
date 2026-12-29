'use client';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { companies } from '@/lib/data';
import { track } from '@/lib/analytics';

const sorts = { price: (a, b) => a.pricePerKw - b.pricePerKw, rating: (a, b) => b.rating - a.rating, warranty: (a, b) => b.warranty - a.warranty };
const inr = (n) => '₹' + n.toLocaleString('en-IN');
const rows = [['Price per kW', c => inr(c.pricePerKw)], ['Warranty', c => c.warranty + ' yrs'], ['Rating', c => c.rating + ' / 5'], ['Panel efficiency', c => c.efficiency + '%'], ['PM Surya Ghar subsidy', c => c.subsidy ? 'Eligible' : 'Not offered'], ['5 kW system (before subsidy)', c => inr(c.pricePerKw * 5)]];

export default function CompanyGrid({ limit, compare = false }) {
  const [sort, setSort] = useState('price');
  const [sel, setSel] = useState([]);
  const viewed = useRef(false);
  const list = useMemo(() => [...companies].sort(sorts[sort]).slice(0, limit || 99), [sort, limit]);
  const picked = companies.filter(c => sel.includes(c.slug));

  const toggle = (s) => {
    setSel(p => p.includes(s) ? p.filter(x => x !== s) : p.length < 3 ? [...p, s] : p);
    track('compare_select', { company: s });
  };
  const changeSort = (k) => { if (k !== sort) { setSort(k); track('compare_sort', { by: k }); } };
  useEffect(() => { if (picked.length >= 2 && !viewed.current) { viewed.current = true; track('compare_table_viewed', { count: picked.length }); } }, [picked.length]);

  return (<div>
    {compare && <div className="mb-6 flex flex-wrap items-center gap-2" role="group" aria-label="Sort installers by"><span className="tag border-0 pl-0">Sort by</span>{Object.keys(sorts).map(k => <button key={k} type="button" aria-pressed={sort === k} onClick={() => changeSort(k)} className={`btn btn-sm capitalize ${sort === k ? 'is-active' : 'btn-ghost'}`}>{k}</button>)}</div>}
    <div className="grid-auto">{list.map(c => (
      <div key={c.slug} className="card" style={{ '--c': c.color }}>
        <span className="tag" style={{ borderColor: c.color }}>{c.tag}</span>
        <h3 className="mt-4 text-xl">{c.name}</h3>
        <div className="mt-3 text-3xl font-extrabold" style={{ color: c.color }}>{inr(c.pricePerKw)}<span className="text-sm text-tx2"> / kW</span></div>
        <p className="mt-2 text-sm text-tx2">{c.warranty}-year warranty · {c.efficiency}% efficiency · {c.rating}★{c.subsidy ? ' · Subsidy eligible' : ''}</p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Link href={`/book?company=${c.slug}`} onClick={() => track('quote_click', { company: c.slug, where: compare ? 'compare' : 'home' })} className="btn btn-sm" style={{ borderColor: c.color }} aria-label={`Get a quote from ${c.name}`}>Get a quote</Link>
          {compare && <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-sm font-semibold"><input type="checkbox" className="h-5 w-5 accent-[#1f8a46]" checked={sel.includes(c.slug)} onChange={() => toggle(c.slug)} aria-label={`Compare ${c.name}`}/>Compare</label>}
        </div>
      </div>))}</div>
    {compare && (picked.length < 2 ? <p className="mt-8 text-tx2" role="status">Tick two or three companies to compare them side by side.</p> :
      <div className="mt-10 overflow-x-auto"><table className="w-full min-w-[560px] border border-line text-left"><caption className="sr-only-x">Installer comparison</caption><thead><tr><td className="p-3"><span className="sr-only-x">Feature</span></td>{picked.map(c => <th scope="col" key={c.slug} className="p-3 font-display uppercase" style={{ color: c.color }}>{c.name}</th>)}</tr></thead>
        <tbody>{rows.map(([l, f]) => <tr key={l} className="border-t border-line"><th scope="row" className="p-3 text-left font-medium text-tx2">{l}</th>{picked.map(c => <td key={c.slug} className="p-3 font-bold">{f(c)}</td>)}</tr>)}</tbody></table></div>)}
  </div>);
}
