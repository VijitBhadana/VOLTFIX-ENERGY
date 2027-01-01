'use client';
import { ChevronDown } from 'lucide-react';
import CategoryIcon from '@/components/services/CategoryIcon';
import { categories } from '@/lib/catalog';

/** Every category with its services: tick a whole category, or open it and tick single ones. `value` is a Set of names. */
export default function ServicePicker({ value, onChange, error }) {
  const put = (names, on) => { const next = new Set(value); names.forEach((s) => (on ? next.add(s) : next.delete(s))); onChange(next); };
  return (<fieldset className="field" aria-describedby={error ? 'services-err' : 'services-hint'}>
    <legend className="mb-1.5 text-[13.5px] font-semibold text-tx2">Services you offer</legend>
    <span id="services-hint" className="hint mb-2 block">Tick a category for all of its services, or open it to pick single ones. {value.size > 0 && <b className="text-white">{value.size} picked</b>}</span>
    <div className={`pick ${error ? 'pick-bad' : ''}`}>{categories.map((c) => {
      const n = c.services.filter((s) => value.has(s)).length, all = n === c.services.length;
      return (<div key={c.slug} className="pick-row">
        <label className="pick-all"><input type="checkbox" checked={all} ref={(el) => { if (el) el.indeterminate = n > 0 && !all; }} onChange={() => put(c.services, !all)} aria-label={`All of ${c.name}`} /></label>
        <details name="service-category">
        <summary>
          <CategoryIcon name={c.icon} size={20} /><span className="min-w-0 flex-1">{c.name}</span>{n > 0 && <span className="tag live">{all ? 'All' : `${n} of ${c.services.length}`}</span>}<ChevronDown size={18} aria-hidden="true" className="pick-arrow" />
        </summary>
        <div className="pick-list">{c.services.map((s) => <label key={s}><input type="checkbox" checked={value.has(s)} onChange={(e) => put([s], e.target.checked)} />{s}</label>)}</div>
        </details></div>);
    })}</div>
    {error && <span id="services-err" className="field-err" role="alert">{error}</span>}
  </fieldset>);
}
