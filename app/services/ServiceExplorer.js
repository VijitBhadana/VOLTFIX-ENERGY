'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { ArrowRight } from 'lucide-react';
import CategoryIcon from '@/components/services/CategoryIcon';
import ServicePhoto from '@/components/services/ServicePhoto';
import { categories, services, SOLAR_SLUG, solarTools } from '@/lib/catalog';
import { cities } from '@/lib/data';
import { whenIdle } from '@/lib/idle';
import { track } from '@/lib/analytics';
import CategoryRail from './CategoryRail';
import ServiceSearch from './ServiceSearch';
import './services.css';

const norm = (s) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();

// ?city=… from the hero's location search; only a city we serve counts. A component of its own, because on a static
// page whatever reads the address is left out of the ready-made HTML.
function CityFromAddress({ onCity }) {
  const asked = useSearchParams().get('city');
  useLayoutEffect(() => { onCity(cities.includes(asked) ? asked : ''); }, [asked, onCity]);
  return null;
}

// Every category with its services, a search box beside the page heading that narrows them down, and a
// sticky row of category chips. Rendered on the server too, so every service name is in the page's HTML.
export default function ServiceExplorer() {
  const router = useRouter();
  const [city, setCity] = useState('');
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

  // The 116 service rows are plain links with one click handler between them: 116 <Link>s would each
  // watch the screen and take their share of the start-up time. The booking page is fetched ahead once.
  useEffect(() => whenIdle(() => router.prefetch('/book')), [router]);
  const follow = (e) => {
    const a = e.target.closest('a.svc-row');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    router.push(a.getAttribute('href'));
  };

  // A chip whose section the search has filtered out: clear the search first, then go there.
  const pick = (e, slug) => {
    if (!q) return;
    e.preventDefault();
    flushSync(() => setQuery(''));
    document.getElementById(slug)?.scrollIntoView();
  };

  return (<>
    <Suspense fallback={null}><CityFromAddress onCity={setCity} /></Suspense>
    <section className="svc-top-band">
      <div className="wrap svc-head">
        <div>
          <span className="eyebrow !mb-2.5">Our Services</span>
          <h1 className="text-[clamp(28px,3.4vw,40px)]">{city ? <>Home services in <span className="accent">{city}</span></> : <>All services, <span className="accent">one place</span>.</>}</h1>
          <p className="lead mt-2 !max-w-none text-[15.5px]">{services.length} doorstep services in {categories.length} categories. Pick one, choose a date, and a vetted professional comes to you.{city && ` Your city is filled in when you book.`}</p>
        </div>
        <ServiceSearch value={query} onChange={setQuery} />
      </div>
    </section>
    <div className="rail-bar"><div className="wrap"><CategoryRail onPick={pick} /></div></div>

    <section id="all" className="svc-list">
      <div className="wrap">
        <p role="status" className="mb-4 text-[14px] text-tx2 sm:mb-6">{q ? (count ? `${count} service${count === 1 ? '' : 's'} match “${query.trim()}”.` : '') : `${count} services in ${categories.length} categories.`}</p>
        {q && !count && (
          <div className="feature text-center">
            <h2 className="text-[20px]">Nothing matches “{query.trim()}”</h2>
            <p className="mt-2 text-tx2">Try a shorter word, or tell us what you need and we will find the right professional.</p>
            <Link href={book({})} className="btn mt-5">Describe your job</Link>
          </div>
        )}
        <div className="svc-cats" onClick={follow}>
          {shown.map(({ c, list }, i) => (
            <section key={c.slug} id={c.slug} aria-labelledby={`h-${c.slug}`} className={`svc-cat ${i > 1 ? 'later' : ''}`} style={{ '--n': list.length }}>
              <div className="svc-cat-head">
                <span className="svc-media">
                  {c.image ? <ServicePhoto category={c} sizes="160px" /> : <span className="svc-art"><CategoryIcon name={c.icon} size={32} strokeWidth={1.3} /></span>}
                </span>
                <div className="min-w-0">
                  <CategoryIcon name={c.icon} size={24} className="mb-2 text-volt max-lg:hidden" />
                  <h2 id={`h-${c.slug}`} className="text-[20px] font-semibold sm:text-[21px]">{c.name}</h2>
                  <p className="mt-1 text-[14.5px] leading-relaxed text-tx2">{c.blurb}</p>
                  <Link href={book({ category: c.slug })} prefetch={false} data-track="cta_click" data-track-label={`category_${c.slug}`} data-track-where="services" className="link-arrow mt-0.5 lg:mt-3">Book {c.name} <ArrowRight size={16} className="shrink-0" aria-hidden="true" /></Link>
                  {c.slug === SOLAR_SLUG && (
                    <div className="mt-1 flex flex-wrap gap-2 lg:mt-3">{solarTools.map((t) => <Link key={t.href} href={t.href} className="chip !py-1.5 text-[13.5px]">{t.label}</Link>)}</div>
                  )}
                </div>
              </div>
              <ul className="svc-rows">
                {list.map((s) => <li key={s}><a href={book({ service: s })} data-track="cta_click" data-track-label={`service_${s}`} data-track-where="services" className="svc-row" aria-label={`Book ${s}`}>{s}</a></li>)}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </section>
  </>);
}
