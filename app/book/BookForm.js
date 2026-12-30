'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { companies, cities } from '@/lib/data';
import { categories, getCategory, categoryOf, SOLAR_SLUG } from '@/lib/catalog';
import { track, attribution } from '@/lib/analytics';
import { askLogin, setUser, useSession } from '@/lib/auth';
import { F, sel } from '@/components/forms/Field';

const MY_BOOKINGS_KEY = 'vf_bookings';
const today = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10); // IST

// `initial` comes from the URL, read on the server (see page.js) so the form is in the first HTML —
// no client-render bailout, no layout jump, and the heading is visible to crawlers.
export default function BookForm({ initial }) {
  const [role, setRole] = useState(initial.role);
  const [category, setCategory] = useState(initial.category);
  const [service, setService] = useState(initial.service);
  const [msg, setMsg] = useState(null); const [errs, setErrs] = useState({}); const [busy, setBusy] = useState(false);
  const started = useRef(false);
  const formEl = useRef(null);
  const asked = useRef(false);
  // Booking needs an account: name, phone and email are filled in from it and the booking is saved to it.
  // Professionals can apply without one.
  const { user, status } = useSession();
  const pro = role === 'electrician';
  const needsLogin = !pro && status === 'out';
  const evt = pro ? 'electrician' : 'booking';
  const cat = getCategory(category);
  const solar = (cat?.slug || categoryOf(service)?.slug) === SOLAR_SLUG;

  function switchRole(r) { if (r !== role) { setRole(r); setMsg(null); setErrs({}); started.current = false; } }
  const onFocus = () => { if (!started.current) { started.current = true; track(`${evt}_started`, { source: initial.company || initial.service || initial.category || undefined }); } };
  function pickCategory(slug) { setCategory(slug); if (service && categoryOf(service)?.slug !== slug) setService(''); }
  function pickService(s) { setService(s); if (s && !category) setCategory(categoryOf(s)?.slug || ''); }

  // This page with the choices made so far, for coming back after signing up.
  const here = () => {
    const f = formEl.current;
    const q = Object.entries({ category, service, city: f?.city?.value, company: f?.company?.value }).filter(([, v]) => v);
    return `/book${q.length ? `?${new URLSearchParams(q)}` : ''}`;
  };
  const login = () => askLogin(here(), () => setMsg({ ok: true, t: 'You are logged in. Check the details and send your booking.' }));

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
      const res = await fetch(pro ? '/api/electricians' : '/api/bookings', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(body) });
      const d = await res.json().catch(() => ({}));
      if (res.status === 401 && !pro) { // the session ended while the form was open
        setUser(null); asked.current = true; login();
        return;
      }
      if (!res.ok) {
        setErrs(d.fields || {});
        requestAnimationFrame(() => form.querySelector('[aria-invalid="true"]')?.focus());
        setMsg({ t: d.error || 'Something went wrong. Please try again.' });
        track(`${evt}_failed`, { status: res.status });
        return;
      }
      if (pro) {
        setMsg({ ok: true, t: 'Application sent. We will call you within 2 working days.' });
        track('electrician_applied', { city: body.city, experience: Number(body.experience) || 0, ...attribution() });
      } else {
        // Remember the booking on this device so "My bookings" works without retyping anything.
        try { const list = JSON.parse(localStorage.getItem(MY_BOOKINGS_KEY) || '[]').filter(x => x.ref !== d.ref); list.unshift({ ref: d.ref, email: String(body.email).trim().toLowerCase() }); localStorage.setItem(MY_BOOKINGS_KEY, JSON.stringify(list.slice(0, 10))); } catch {}
        setMsg({ ok: true, ref: d.ref, t: 'Booking sent. A professional will confirm by phone shortly.' });
        track('booking_submitted', { service: body.service, category: categoryOf(body.service)?.slug, city: body.city, company: body.company || 'none', ...attribution() });
        setService('');
      }
      form.reset();
    } catch {
      setMsg({ t: 'We could not reach the server. Check your connection and try again.' });
      track(`${evt}_failed`, { status: 0 });
    } finally { setBusy(false); }
  }

  const E = errs;
  return (<main id="main" tabIndex={-1}><section className="page-top"><div className="wrap" style={{maxWidth:760}}>
    <span className="eyebrow">{pro ? 'Join as a pro' : 'Book'}</span>
    <h1 className="title !text-[clamp(30px,4vw,42px)]">{pro ? 'Join as a professional' : cat ? `Book ${cat.name}` : 'Book a service'}</h1>
    <p className="lead mb-6 sm:mb-8">{pro ? 'Electricians, plumbers, cleaners, technicians and beauty experts: apply once and get jobs in your city.' : 'Tell us what you need and when. A vetted professional confirms by phone and comes to your door.'}</p>
    <div className="mb-6 grid grid-cols-[1fr_1.2fr] gap-3 sm:mb-8 sm:flex sm:flex-wrap" role="group" aria-label="I am">
      <button type="button" aria-pressed={!pro} onClick={() => switchRole('customer')} className={`btn btn-sm max-sm:px-2 ${!pro?'is-active':'btn-ghost'}`}>I need a service</button>
      <button type="button" aria-pressed={pro} onClick={() => switchRole('electrician')} className={`btn btn-sm max-sm:px-2 ${pro?'is-active':'btn-ghost'}`}>I am a professional</button></div>
    {/* There from the start, so the form does not jump when the session has been checked; hidden for members (.for-guests in profile-menu.css). */}
    {!pro && status !== 'in' && <p className="for-guests hint -mt-3 mb-5 sm:-mt-4 sm:mb-6">You need an account to book. <button type="button" className="text-link max-sm:min-h-[44px]" onClick={login}>Log in or sign up</button></p>}
    {/* Not keyed by the user: logging in fills the empty fields and keeps what was typed. */}
    <form key={role} ref={formEl} onSubmit={submit} onFocusCapture={onFocus} className="card static sm:!p-8">
      <div className="hp" aria-hidden="true"><label>Leave this empty<input name="website" tabIndex={-1} autoComplete="off"/></label></div>
      {!pro && <>
        <div className="grid gap-x-5 sm:grid-cols-2">
          {/* no `name`: the category only narrows the list below, the API receives the service */}
          <F l="Category" n="category"><select id="category" value={category} onChange={(e) => pickCategory(e.target.value)}><option value="">All categories</option>{categories.map(c => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select></F>
          <F l="Service" n="service" error={E.service}><select {...sel('service', E.service, { required:true, value: service, onChange: (e) => pickService(e.target.value) })}><option value="" disabled>Select a service</option>
            {cat ? cat.services.map(s => <option key={s}>{s}</option>) : categories.map(c => <optgroup key={c.slug} label={c.name}>{c.services.map(s => <option key={s}>{s}</option>)}</optgroup>)}
          </select></F>
        </div>
      </>}
      <F l="Full name" n="name" error={E.name} autoComplete="name" minLength={2} maxLength={80} defaultValue={user?.name}/>
      <div className="grid gap-x-5 sm:grid-cols-2">
        <F l="Mobile number" n="phone" error={E.phone} type="tel" inputMode="tel" autoComplete="tel" placeholder="98765 43210" minLength={10} maxLength={20} defaultValue={user?.phone?.slice(-10)}/>
        <F l="Email" n="email" error={E.email} type="email" autoComplete="email" maxLength={120} defaultValue={user?.email}/>
      </div>
      <F l="City" n="city" error={E.city}><select {...sel('city', E.city, { required:true, defaultValue: initial.city })}><option value="" disabled>Select a city</option>{cities.map(c => <option key={c}>{c}</option>)}</select></F>
      {pro ? <>
        <F l="Skills or trade (e.g. plumbing, AC repair, wiring, salon)" n="skills" error={E.skills} maxLength={200}/>
        <F l="Years of experience" n="experience" error={E.experience} type="number" min="0" max="60" inputMode="numeric"/>
        <F l="Licence number (optional)" n="license" error={E.license} required={false} maxLength={60}/>
      </> : <>
        <F l="Preferred date" n="date" error={E.date} type="date" min={today()}/>
        {solar && <F l="Solar installer (optional)" n="company" error={E.company}><select {...sel('company', E.company, { defaultValue: initial.company })}><option value="">No preference</option>{companies.map(c => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select></F>}
        <F l="Notes (optional)" n="notes" error={E.notes}><textarea {...sel('notes', E.notes, { rows:3, maxLength:1000, placeholder: 'Anything the professional should know: the problem, brand, floor, timing…' })}/></F>
      </>}
      <button className="btn w-full" disabled={busy}>{busy ? 'Sending…' : pro ? 'Send application' : 'Send booking'}</button>
      <div aria-live="polite">
        {msg && <p role="status" className={`msg ${msg.ok ? 'ok' : 'bad'}`}>{msg.t}</p>}
        {msg?.ref && <p className="hint mt-2">Your reference: <strong className="text-white">{msg.ref}</strong>. It is saved in <Link href="/account" className="text-volt underline">your account</Link>.</p>}
      </div>
    </form></div></section></main>);
}
