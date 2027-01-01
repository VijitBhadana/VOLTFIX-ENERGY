'use client';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { Bell, CalendarCheck, KeyRound, MapPin, Phone } from 'lucide-react';
import { CodeField, F, sel } from '@/components/forms/Field';
import Ask from '@/components/ui/Ask';
import { Loading, Sk } from '@/components/ui/Skeleton';
import { Rating } from '@/components/ui/Stars';
import Switch from '@/components/ui/Switch';
import { track } from '@/lib/analytics';
import { focusFirstError, post, refreshSession, useSession } from '@/lib/auth';
import { isLive, mobile, statusOf, when } from '@/lib/bookings';
import { cities } from '@/lib/data';
import { useNews } from '@/lib/notifications';
import ServicePicker from './ServicePicker';

const STEPS = [
  [Bell, 'Get requests', 'Pick your services and your city. Every booking that fits gives you a notification.'],
  [CalendarCheck, 'Accept', 'The first to accept gets the job, with the customer’s name, mobile number and address.'],
  [KeyRound, 'Enter the code', 'At the door the customer tells you a code. Enter it to start, and mark the job completed when you are done.'],
];
const HowItWorks = () => (<ul className="grid gap-4 sm:grid-cols-3">{STEPS.map(([Icon, t, d]) => <li key={t} className="feature"><Icon size={22} className="mb-3 text-volt" aria-hidden="true" /><b className="block text-white">{t}</b><span className="mt-1 block text-[14.5px] leading-relaxed text-tx2">{d}</span></li>)}</ul>);

function Profile({ profile, onSaved, onClose }) {
  const [picked, setPicked] = useState(() => new Set(profile?.services));
  const [errs, setErrs] = useState({}); const [msg, setMsg] = useState(null); const [busy, setBusy] = useState(false);
  useEffect(() => { if (!profile) track('electrician_started'); }, [profile]);
  async function submit(e) {
    e.preventDefault(); if (busy) return;
    const form = e.currentTarget;
    if (!picked.size) { setErrs({ services: 'Pick at least one service' }); form.querySelector('.pick')?.scrollIntoView({ block: 'center' }); return; }
    setBusy(true); setErrs({}); setMsg(null);
    const r = await post('/api/jobs/profile', { ...Object.fromEntries(new FormData(form)), services: [...picked] });
    setBusy(false);
    if (!r.ok) { setErrs(r.data.fields || {}); setMsg(r.data.error); focusFirstError(form); if (!profile) track('electrician_failed', { status: r.status }); return; }
    if (!profile) track('electrician_applied', { services: picked.size });
    window.scrollTo({ top: 0 }); // the page gets much shorter
    onSaved();
  }
  return (<form onSubmit={submit} className="card static sm:!p-8">
    <h2 className="mb-1 text-lg">{profile ? 'Your services' : 'Your application'}</h2>
    <p className="hint mb-5">{profile ? 'Adding a service or changing the city may need approval again. Removing one does not.' : 'Tell us what you do and where. Your name and mobile number come from your account.'}</p>
    <ServicePicker value={picked} onChange={(v) => { setPicked(v); setErrs((e) => ({ ...e, services: null })); }} error={errs.services} />
    <div className="grid gap-x-5 sm:grid-cols-2">
      <F l="City you work in" n="city" error={errs.city}><select {...sel('city', errs.city, { required: true, defaultValue: profile?.city || '' })}><option value="" disabled>Select a city</option>{cities.map((c) => <option key={c}>{c}</option>)}</select></F>
      <F l="Years of experience" n="experience" error={errs.experience} type="number" min="0" max="60" inputMode="numeric" defaultValue={profile?.experience} />
    </div>
    <F l="Licence number (optional)" n="license" error={errs.license} required={false} maxLength={60} defaultValue={profile?.license} />
    <F l="About your work (optional)" n="skills" error={errs.skills}><textarea {...sel('skills', errs.skills, { rows: 2, maxLength: 300, defaultValue: profile?.skills, placeholder: 'Training, brands you know, tools you have…' })} /></F>
    <div className="flex flex-wrap gap-3"><button className="btn max-sm:w-full" disabled={busy}>{busy ? 'Sending…' : profile ? 'Save' : 'Send application'}</button>{profile && <button type="button" className="btn btn-ghost max-sm:w-full" onClick={onClose}>Cancel</button>}</div>
    {msg && <p role="alert" className="msg bad">{msg}</p>}
  </form>);
}

function Request({ r, onDone }) {
  const [busy, setBusy] = useState(null); const [err, setErr] = useState(null);
  const answer = async (what) => {
    setBusy(what); setErr(null);
    const a = await post(`/api/jobs/${r.id}/${what}`);
    if (!a.ok) { setErr(a.data.error); setBusy(null); if (a.status !== 409) return; }
    await onDone(a.ok ? null : a.data.error);
  };
  return (<li className="job">
    <div className="job-top"><h3>{r.service}</h3><span className="tag">{when(r.date)}</span></div>
    <p className="job-sub"><span>{r.city}</span><span>You see the customer’s name, number and address after you accept.</span></p>
    <div className="job-do"><button type="button" className="btn btn-sm" disabled={!!busy || r.busy} onClick={() => answer('accept')}>{busy === 'accept' ? 'Accepting…' : 'Accept'}</button><button type="button" className="btn btn-ghost btn-sm" disabled={!!busy} onClick={() => answer('pass')}>Not for me</button></div>
    {r.busy && <p className="hint mt-3">You already have a job on this day. You can accept once it is completed.</p>}
    {err && <p role="alert" className="msg bad">{err}</p>}
  </li>);
}

function Job({ j, onDone }) {
  const [errs, setErrs] = useState({}); const [msg, setMsg] = useState(null); const [busy, setBusy] = useState(false);
  async function arrive(e) {
    e.preventDefault(); if (busy) return;
    const form = e.currentTarget;
    setBusy(true); setErrs({}); setMsg(null);
    const r = await post(`/api/jobs/${j.id}/arrive`, { code: form.code.value });
    setBusy(false);
    if (r.ok) onDone(); else { setErrs(r.data.fields || {}); setMsg(r.data.fields ? null : r.data.error); form.code.select(); }
  }
  const act = (what) => async () => { const r = await post(`/api/jobs/${j.id}/${what}`); if (!r.ok) return r.data.error; await onDone(); };
  return (<li className="job">
    <div className="job-top"><h3>{j.service}</h3><span className="tag live">{statusOf(j)}</span></div>
    <p className="job-sub"><span>{when(j.date)}</span><span>{j.city}</span><span>{j.ref}</span></p>
    <div className="job-who"><p className="min-w-0"><b>{j.name}</b></p><a className="btn btn-ghost btn-sm" href={`tel:${j.phone}`}><Phone size={16} aria-hidden="true" /> {mobile(j.phone)}</a></div>
    {j.address && <p className="mt-3 flex gap-2 text-[15px]"><MapPin size={18} className="mt-0.5 flex-none text-volt" aria-hidden="true" /><a className="text-link min-w-0 [overflow-wrap:anywhere]" target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${j.address}, ${j.city}`)}`}>{j.address}</a></p>}
    {j.notes && <p className="hint mt-3">“{j.notes}”</p>}
    <p className="hint mt-3">Services are paid online only. Do not take cash from the customer.</p>
    {j.status === 'accepted' ? <>
      <form onSubmit={arrive} className="mt-4 max-w-[340px]"><CodeField l="Code from the customer" id={`code-${j.id}`} error={errs.code} autoComplete="off" pattern="\d{3}\s?\d{3}" maxLength={7} />
        <button className="btn w-full" disabled={busy}>{busy ? 'Checking…' : 'I am here, start the work'}</button>{msg && <p role="alert" className="msg bad">{msg}</p>}</form>
      <div className="job-do"><Ask question="Give this job back? Another professional will get it, and you cannot take it again." yes="Give it back" no="Keep it" act={act('release')}>I cannot go</Ask></div>
    </> : <div className="job-do"><Ask className="btn" question="Is the work finished?" yes="Yes, completed" no="Not yet" act={act('complete')}>Work completed</Ask></div>}
  </li>);
}

function Board({ data, reload }) {
  const { profile, rating, open, jobs } = data;
  const [edit, setEdit] = useState(false); const [note, setNote] = useState(null);
  const [on, setOn] = useState(profile.available);
  useEffect(() => { setOn(profile.available); }, [profile.available]);
  const live = jobs.filter(isLive), over = jobs.filter((j) => !isLive(j));
  const done = async (text) => { setNote(text || null); await reload(); };
  async function flip(v) { setOn(v); const r = await post('/api/jobs/available', { available: v }); if (!r.ok) { setOn(!v); setNote(r.data.error); } else reload(); }

  return (<div className="grid gap-4 sm:gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
    <div className="grid min-w-0 content-start gap-4 sm:gap-6">
      {profile.status === 'new' && <div className="card static"><h2 className="mb-2 text-lg">Your application is being checked</h2><p className="hint">You get requests as soon as it is approved. You will see a notification here on the website.</p></div>}
      {profile.status === 'rejected' && <div className="card static"><h2 className="mb-2 text-lg">Your application was not approved</h2><p className="hint">You do not get requests at the moment. You can change your services and send them again.</p></div>}
      {note && <p role="alert" className="msg bad !mt-0">{note}</p>}
      {live.length > 0 && <div className="card static"><h2 className="text-lg">Your jobs</h2><ul>{live.map((j) => <Job key={j.id} j={j} onDone={() => done()} />)}</ul></div>}
      {profile.status === 'approved' && <div className="card static"><h2 className="text-lg">New requests{open.length > 0 && ` (${open.length})`}</h2>
        {open.length ? <ul>{open.map((r) => <Request key={r.id} r={r} onDone={done} />)}</ul>
          : <p className="hint mt-2">{on ? `Nothing right now. New bookings for your services in ${profile.city} appear here by themselves.` : 'You are not taking new jobs. Switch it on to see requests.'}</p>}</div>}
      {edit && <Profile profile={profile} onClose={() => setEdit(false)} onSaved={() => { setEdit(false); done(); }} />}
    </div>
    <div className="grid min-w-0 content-start gap-4 sm:gap-6">
      {profile.status === 'approved' && <div className="card static"><Switch on={on} onChange={flip} label="Taking new jobs" note={on ? 'You get requests.' : 'You get no requests.'} /></div>}
      <div className="card static"><h2 className="mb-4 text-lg">Your services</h2>
        <dl className="kv"><dt>City</dt><dd>{profile.city}</dd><dt>Services</dt><dd>{profile.services.length > 6 ? `${profile.services.slice(0, 6).join(', ')} and ${profile.services.length - 6} more` : profile.services.join(', ')}</dd>
          <dt>Rating</dt><dd>{rating.stars ? <Rating stars={rating.stars} n={rating.n} /> : 'No ratings yet'}</dd></dl>
        {!edit && <button type="button" className="btn btn-ghost btn-sm mt-5 max-sm:w-full" onClick={() => setEdit(true)}>Change services</button>}</div>
      {over.length > 0 && <div className="card static"><h2 className="text-lg">Finished</h2><ul>{over.map((j) => (<li key={j.id} className="job !py-3"><div className="job-top"><h3>{j.service}</h3><span className="tag">{statusOf(j)}</span></div><p className="job-sub"><span>{when(j.date)}</span><span>{j.name}</span>{j.stars && <Rating stars={j.stars} />}</p></li>))}</ul></div>}
    </div>
  </div>);
}

export default function WorkClient() {
  const { status, user, admin } = useSession();
  const pro = user?.role === 'pro';
  const [data, setData] = useState(null); const [err, setErr] = useState(null);
  const load = useCallback(async () => {
    const res = await fetch('/api/jobs', { cache: 'no-store' }).catch(() => null);
    if (res?.status === 401) { refreshSession(); return; }
    const d = await res?.json().catch(() => null);
    if (res?.ok && d) { setData(d); setErr(null); } else setErr(d?.error || 'We could not reach the server. Please try again.');
  }, []);
  useEffect(() => { if (pro) load(); }, [pro, load]);
  useNews(() => { if (pro) load(); }, true); // a request somebody else took disappears without a message

  return (<main id="main" tabIndex={-1}><section className="page-top pb-20"><div className="wrap">
    <span className="eyebrow">For professionals</span>
    <h1 className="title mb-6">{status === 'out' ? 'Get jobs near you' : 'My jobs'}</h1>
    {status === 'loading' || (pro && !data && !err) ? <Loading label="Loading your jobs…" className="card static"><Sk className="mb-4 h-5 w-40" /><Sk className="mb-3 h-4 w-full" /><Sk className="mb-3 h-4 w-3/4" /><Sk className="h-11 w-32" /></Loading>
      : !pro ? <div className="grid gap-6"><HowItWorks />
        {admin ? <p className="hint">You are logged in as the admin. Applications are in the <Link href="/admin#applications" className="text-link">admin panel</Link>.</p>
          : status === 'in' ? <p className="hint max-w-[620px]">You are logged in with a customer account. To work with VoltFix, log out and sign up as a professional with another email address: professionals verify their Aadhaar when they sign up.</p>
          : <div className="flex flex-wrap gap-3"><Link href="/signup?role=pro&next=/work" className="btn max-sm:w-full">Sign up as a professional</Link><Link href="/login?next=/work" className="btn btn-ghost max-sm:w-full">Log in</Link></div>}</div>
      : !data ? <><p role="alert" className="msg bad !mt-0 mb-4">{err}</p><button type="button" className="btn btn-sm" onClick={load}>Try again</button></>
      : data.profile ? <Board data={data} reload={load} />
      : <div className="grid gap-6"><HowItWorks /><Profile onSaved={load} /></div>}
  </div></section></main>);
}
