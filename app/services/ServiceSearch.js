'use client';
import { useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';

// Names from the catalogue, so every hint finds something when it is typed.
const HINTS = ['AC repair', 'Bathroom deep cleaning', 'Tap & mixer repair', 'Full home painting', 'Refrigerator repair', 'Cockroach control', 'Solar installation', 'Fan installation & repair'];

// The search box. Its hint changes every few seconds; it is drawn over the empty input (a real
// placeholder cannot be animated) and stays put for visitors who ask for reduced motion.
export default function ServiceSearch({ value, onChange }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (value || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => setI((n) => (n + 1) % HINTS.length), 2400);
    return () => clearInterval(t);
  }, [value]);

  return (
    <div className="search-box svc-search" role="search">
      <Search size={20} className="shrink-0 text-volt" aria-hidden="true" />
      <label htmlFor="svc-q" className="sr-only-x">Search services</label>
      <div className="svc-search-field">
        <input id="svc-q" type="search" value={value} onChange={(e) => onChange(e.target.value)} autoComplete="off" maxLength={60} />
        {!value && <span className="svc-hint" aria-hidden="true">Search for <span key={i}>“{HINTS[i]}”</span></span>}
      </div>
      {value && <button type="button" onClick={() => onChange('')} className="grid h-11 w-11 shrink-0 place-items-center rounded-md text-tx2 hover:text-white" aria-label="Clear search"><X size={18} aria-hidden="true" /></button>}
    </div>
  );
}
