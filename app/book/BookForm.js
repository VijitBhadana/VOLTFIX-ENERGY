'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { companies, cities } from '@/lib/data';
import { categories, getCategory, categoryOf, SOLAR_SLUG } from '@/lib/catalog';
import { StartCode } from '@/components/bookings/BookingCards';
import { track, attribution } from '@/lib/analytics';
import { askLogin, setUser, useSession } from '@/lib/auth';
import { today } from '@/lib/bookings';
import { F, sel } from '@/components/forms/Field';

const MY_BOOKINGS_KEY = 'vf_bookings';

// `initial` comes from the URL, read on the server (see page.js) so the form is in the first HTML —
// no client-render bailout, no layout jump, and the heading is visible to crawlers.
export default function BookForm({ initial }) {
  const [bought, setBought] = useState(null); // { ref, code, service, city }: shown instead of the form
  const [category, setCategory] = useState(initial.category);
  const [service, setService] = useState(initial.service);
  const [msg, setMsg] = useState(null); const [errs, setErrs] = useState({}); const [busy, setBusy] = useState(false);
  const started = useRef(false);
  const formEl = useRef(null);
  const asked = useRef(false);
  // Booking needs an account: name, phone and email are filled in from it and the booking is saved to it.
  const { user, status } = useSession();
  const needsLogin = status === 'out';
  const cat = getCategory(category);
  const solar = (cat?.slug || categoryOf(service)?.slug) === SOLAR_SLUG;

  const onFocus = () => { if (!started.current) { started.current = true; track('booking_started', { source: initial.company || initial.service || initial.category || undefined }); } };
  function pickCategory(slug) { setCategory(slug); if (service && categoryOf(service)?.slug !== slug) setService(''); }
  function pickService(s) { setService(s); if (s && !category) setCategory(categoryOf(s)?.slug || ''); }

  // This page with the choices made so far, for coming back after signing up.
  const here = () => {
    const f = formEl.current;
    const q = Object.entries({ category, service, city: f?.city?.value, company: f?.company?.value }).filter(([, v]) => v);
    return `/book${q.length ? `?${new URLSearchParams(q)}` : ''}`;
  };
  const login = () => askLogin(here(), () => setMsg({ ok: true, t: 'You are logged in. Check the details and purchase the service.' }));

  // Opened directly (a shared link, a new tab) while signed out: ask before the form is filled in, once.
  useEffect(() => {
    if (!needsLogin || asked.current) return;
    asked.current = true;
    askLogin(here(), () => {});
  }, [needsLogin]);

  async function submit(e) {
    e.preventDefault(); if (busy) return;
    if (needsLogin) { login(); return; }
    setBusy(true); setMsg(null); setErrs({});
    const form = e.currentTarget;
    const body = Object.fromEntries(new FormData(form));
    try {
      const res = await fetch('/api/bookings', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(body) });
      const d = await res.json().catch(() => ({}));
      if (res.status === 401) { // the session ended while the form was open
        setUser(null); asked.current = true; login();
        return;
      }
      if (!res.ok) {
        setErrs(d.fields || {});
        requestAnimationFrame(() => form.querySelector('[aria-invalid="true"]')?.focus());
        setMsg({ t: d.error || 'Something went wrong. Please try again.' });
        track('booking_failed', { status: res.status });
        return;
      }
      // Remember the booking on this device so "My bookings" works without retyping anything.
      try { const list = JSON.parse(localStorage.getItem(MY_BOOKINGS_KEY) || '[]').filter(x => x.ref !== d.ref); list.unshift({ ref: d.ref, email: String(body.email).trim().toLowerCase() }); localStorage.setItem(MY_BOOKINGS_KEY, JSON.stringify(list.slice(0, 10))); } catch {}
      track('booking_submitted', { service: body.service, category: categoryOf(body.service)?.slug, city: body.city, company: body.company || 'none', ...attribution() });
      setService(''); setBought({ ref: d.ref, code: d.code, service: body.service, city: body.city });
      window.scrollTo({ top: 0 });
    } catch {
      setMsg({ t: 'We could not reach the server. Check your connection and try again.' });
      track('booking_failed', { status: 0 });
    } finally { setBusy(false); }
  }

  if (bought) return (<main id="main" tabIndex={-1}><section className="page-top"><div className="wrap" style={{maxWidth:760}}>
    <span className="eyebrow">Purchased</span>
    <h1 className="title !text-[clamp(28px,4vw,38px)]" role="status">Your service is purchased</h1>
    <div className="card static sm:!p-8">
      <p className="font-semibold text-white">{bought.service}</p>
      <p className="hint">Reference {bought.ref}</p>
      {bought.code && <StartCode code={bought.code} note="Tell it to the professional only when they are at your door. It is also in your account." />}
      <p className="hint mt-4">Every professional for this service in {bought.city} has the request on their page. As soon as one accepts, you get a notification here on the website, with their name and mobile number.</p>
      <div className="mt-6 flex flex-wrap gap-3"><Link href="/account" className="btn max-sm:w-full">See my booking</Link><button type="button" className="btn btn-ghost max-sm:w-full" onClick={() => { setBought(null); started.current = false; }}>Purchase another service</button></div>
    </div></div></section></main>);

  const E = errs;
  return (<main id="main" tabIndex={-1}><section className="page-top"><div className="wrap" style={{maxWidth:760}}>
    <span className="eyebrow">Book</span>
    <h1 className="title !text-[clamp(30px,4vw,42px)]">{cat ? `Book ${cat.name}` : 'Book a service'}</h1>
    <p className="lead mb-5 sm:mb-6">Tell us what you need, where and when. A professional in your city accepts, and you see who is coming.</p>
    {/* There from the start, so the form does not jump when the session has been checked; hidden for members (.for-guests in profile-menu.css). */}
    {status !== 'in' && <p className="for-guests hint mb-5 sm:mb-6">You need an account to book. <button type="button" className="text-link max-sm:min-h-[44px]" onClick={login}>Log in or sign up</button></p>}
    {/* Not keyed by the user: logging in fills the empty fields and keeps what was typed. */}
    <form ref={formEl} onSubmit={submit} onFocusCapture={onFocus} className="card static sm:!p-8">
      <div className="hp" aria-hidden="true"><label>Leave this empty<input name="website" tabIndex={-1} autoComplete="off"/></label></div>
      <div className="grid gap-x-5 sm:grid-cols-2">
        {/* no `name`: the category only narrows the list below, the API receives the service */}
        <F l="Category" n="category"><select id="category" value={category} onChange={(e) => pickCategory(e.target.value)}><option value="">All categories</option>{categories.map(c => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select></F>
        <F l="Service" n="service" error={E.service}><select {...sel('service', E.service, { required:true, value: service, onChange: (e) => pickService(e.target.value) })}><option value="" disabled>Select a service</option>
          {cat ? cat.services.map(s => <option key={s}>{s}</option>) : categories.map(c => <optgroup key={c.slug} label={c.name}>{c.services.map(s => <option key={s}>{s}</option>)}</optgroup>)}
        </select></F>
      </div>
      <F l="Full name" n="name" error={E.name} autoComplete="name" minLength={2} maxLength={80} defaultValue={user?.name}/>
      <div className="grid gap-x-5 sm:grid-cols-2">
        <F l="Mobile number" n="phone" error={E.phone} type="tel" inputMode="tel" autoComplete="tel" placeholder="98765 43210" minLength={10} maxLength={20} defaultValue={user?.phone?.slice(-10)}/>
        <F l="Email" n="email" error={E.email} type="email" autoComplete="email" maxLength={120} defaultValue={user?.email}/>
      </div>
      <F l="City" n="city" error={E.city}><select {...sel('city', E.city, { required:true, defaultValue: initial.city })}><option value="" disabled>Select a city</option>{cities.map(c => <option key={c}>{c}</option>)}</select></F>
      <F l="Address" n="address" error={E.address} hint="House or flat, street, area and PIN code. Professionals see it only after accepting."><textarea {...sel('address', E.address, { required: true, rows: 2, minLength: 8, maxLength: 300, autoComplete: 'street-address' })}/></F>
      <F l="Preferred date" n="date" error={E.date} type="date" min={today()}/>
      {solar && <F l="Solar installer (optional)" n="company" error={E.company}><select {...sel('company', E.company, { defaultValue: initial.company })}><option value="">No preference</option>{companies.map(c => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select></F>}
      <F l="Notes (optional)" n="notes" error={E.notes}><textarea {...sel('notes', E.notes, { rows:3, maxLength:1000, placeholder: 'Anything the professional should know: the problem, brand, floor, timing…' })}/></F>
      <p className="hint mb-4">Payment is online only. Online payment is not connected yet, so nothing is charged now.</p>
      <button className="btn w-full" disabled={busy}>{busy ? 'Purchasing…' : 'Purchase service'}</button>
      <div aria-live="polite">
        {msg && <p role="status" className={`msg ${msg.ok ? 'ok' : 'bad'}`}>{msg.t}</p>}
      </div>
    </form></div></section></main>);
}
