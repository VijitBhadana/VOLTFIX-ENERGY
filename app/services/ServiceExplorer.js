'use client';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { ArrowRight } from 'lucide-react';
import CategoryIcon from '@/components/services/CategoryIcon';
import ServicePhoto from '@/components/services/ServicePhoto';
import { categories, SOLAR_SLUG, solarTools } from '@/lib/catalog';
import { track } from '@/lib/analytics';
import CategoryRail from './CategoryRail';
import ServiceSearch from './ServiceSearch';
import './services.css';

const norm = (s) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();

// Every category with its services, a search box beside the page heading (children) that narrows them
// down, and a sticky row of category chips. Rendered on the server too, so every service name is in the page's HTML.
export default function ServiceExplorer({ city = '', children }) {
  const [query, setQuery] = useState('');
  const q = norm(query);
  const sent = useRef('');

  const shown = useMemo(() => {
    if (!q) return categories.map((c) => ({ c, list: c.services }));
    const words = q.split(' ');
    const hit = (text) => { const t = norm(text); return words.every((w) => t.includes(w)); };
    return categories
      .map((c) => ({ c, list: hit(`${c.name} ${c.blurb}`) ? c.services : c.services.filter(hit) }))
      .filter((x) => x.list.length);
  }, [q]);
  const count = shown.reduce((n, x) => n + x.list.length, 0);

  // one analytics event per settled search, not per keystroke
  useEffect(() => {
    if (q.length < 3 || q === sent.current) return;
    const t = setTimeout(() => { sent.current = q; track('service_search', { q: q.slice(0, 60), results: count }); }, 900);
    return () => clearTimeout(t);
  }, [q, count]);

  const book = (params) => `/book?${new URLSearchParams({ ...params, ...(city ? { city } : {}) })}`;

  // A chip whose section the search has filtered out: clear the search first, then go there.
  const pick = (e, slug) => {
    if (!q) return;
    e.preventDefault();
    flushSync(() => setQuery(''));
    document.getElementById(slug)?.scrollIntoView();
  };

  return (<>
    <section className="svc-top-band">
      <div className="wrap svc-head">
        <div>{children}</div>
        <ServiceSearch value={query} onChange={setQuery} />
      </div>
    </section>
    <div className="sticky top-[76px] z-20 border-y border-[#1b2420] bg-[rgba(6,10,9,.9)] backdrop-blur-md">
      <div className="wrap py-2"><CategoryRail onPick={pick} /></div>
    </div>

    <section id="all" className="scroll-mt-[144px] !pt-8">
      <div className="wrap">
        <p role="status" className="mb-6 text-[14px] text-tx2">{q ? (count ? `${count} service${count === 1 ? '' : 's'} match “${query.trim()}”.` : '') : `${count} services in ${categories.length} categories.`}</p>
        {q && !count && (
          <div className="feature text-center">
            <h2 className="text-[20px]">Nothing matches “{query.trim()}”</h2>
            <p className="mt-2 text-tx2">Try a shorter word, or tell us what you need and we will find the right professional.</p>
            <Link href={book({})} className="btn mt-5">Describe your job</Link>
          </div>
        )}
        <div className="flex flex-col gap-6">
          {shown.map(({ c, list }) => (
            <section key={c.slug} id={c.slug} aria-labelledby={`h-${c.slug}`} className="scroll-mt-[160px] rounded-2xl border border-line bg-[var(--surface)] p-5 sm:p-6">
              <div className="grid gap-6 md:grid-cols-[minmax(0,300px)_1fr]">
                <div className="flex gap-4">
                  <span className="svc-media !w-[84px] shrink-0 self-start">
                    {c.image ? <ServicePhoto category={c} sizes="160px" /> : <span className="svc-art"><CategoryIcon name={c.icon} size={32} strokeWidth={1.3} /></span>}
                  </span>
                  <div className="min-w-0">
                    <CategoryIcon name={c.icon} size={24} className="text-volt" />
                    <h2 id={`h-${c.slug}`} className="mt-2 text-[21px] font-semibold">{c.name}</h2>
                    <p className="mt-1 text-[14.5px] leading-relaxed text-tx2">{c.blurb}</p>
                    <Link href={book({ category: c.slug })} data-track="cta_click" data-track-label={`category_${c.slug}`} data-track-where="services" className="link-arrow mt-3">Book {c.name} <ArrowRight size={16} aria-hidden="true" /></Link>
                    {c.slug === SOLAR_SLUG && (
                      <div className="mt-3 flex flex-wrap gap-2">{solarTools.map((t) => <Link key={t.href} href={t.href} className="chip !py-1.5 text-[13.5px]">{t.label}</Link>)}</div>
                    )}
                  </div>
                </div>
                <ul className="grid content-start gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
                  {list.map((s) => (
                    <li key={s}>
                      <Link href={book({ service: s })} data-track="cta_click" data-track-label={`service_${s}`} data-track-where="services" className="svc-row" aria-label={`Book ${s}`}>
                        <span>{s}</span><ArrowRight size={16} className="shrink-0 text-volt" aria-hidden="true" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          ))}
        </div>
      </div>
    </section>
  </>);
}
