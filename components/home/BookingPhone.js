'use client';
import { useEffect, useRef, useState } from 'react';
import { BatteryMedium, Bell, CalendarCheck, Check, ChevronDown, ChevronLeft, MapPin, Pause, Phone, Play, Search, ShieldCheck, Signal, UserRound, Wifi } from 'lucide-react';
import CategoryIcon from '@/components/services/CategoryIcon';
import { LogoMark } from '@/components/site/Logo';

// A phone that plays through a booking: the same steps, in the same order, as the form on /book.
// It runs only while it is on screen, can be paused, and stands still for visitors who ask for
// reduced motion (they step through it with the buttons). The screens are an illustration, hidden
// from assistive technology; the buttons under the phone say what each step is.
const STEPS = [
  { name: 'Choose', label: 'Choose a service', ms: 4600 },
  { name: 'Date', label: 'Pick a date', ms: 3600 },
  { name: 'Send', label: 'Send your booking', ms: 3600 },
  { name: 'Done', label: 'We come to you', ms: 5000 },
];
const cats = [['BrushCleaning', 'Cleaning', 'sky'], ['ShowerHead', 'Plumbing', 'peach'], ['PlugZap', 'Electrical', 'mint'], ['AirVent', 'AC', 'lilac']];
const popular = [['AirVent', 'AC repair', 'AC Service', 'blue'], ['ShowerHead', 'Tap & mixer repair', 'Plumbing', 'orange'], ['BrushCleaning', 'Bathroom deep cleaning', 'Home Cleaning', 'violet']];
const days = Array.from({ length: 21 }, (_, i) => i + 9); // no month shown, so the sample never goes out of date

const Top = ({ children }) => <div className="bp-bar"><span className="bp-back"><ChevronLeft size={17} /></span><b>{children}</b></div>;

function Choose() {
  return (<>
    <div className="bp-head">
      <span className="bp-logo"><LogoMark className="h-6 w-6" /><b>Volt<i>Fix</i></b></span>
      <span className="bp-round"><Bell size={14} /><em /></span><span className="bp-round bp-dark"><UserRound size={14} /></span>
    </div>
    <div className="bp-loc"><MapPin size={12} />Pune<ChevronDown size={12} /></div>
    <div className="bp-search"><Search size={14} /><span className="bp-typed">AC repair</span></div>
    <div className="bp-sheet">
      <div className="bp-cats">{cats.map(([icon, name, tone]) => <span key={name}><i className={`bp-${tone}`}><CategoryIcon name={icon} size={19} strokeWidth={1.9} /></i>{name}</span>)}</div>
      <div className="bp-row"><b>Popular services</b><em>See all</em></div>
      {popular.map(([icon, name, cat, tone], i) => (
        <div key={name} className={`bp-item ${i ? '' : 'bp-pick'}`} style={{ '--n': i }}>
          <i className={`bp-g-${tone}`}><CategoryIcon name={icon} size={22} strokeWidth={1.8} /></i>
          <span><b>{name}</b><small>{cat}</small><em>Book now</em></span>{!i && <span className="bp-tap" />}
        </div>
      ))}
    </div>
  </>);
}

function PickDate() {
  return (<>
    <Top>Pick a date</Top>
    <div className="bp-sheet">
      <div className="bp-item bp-still"><i className="bp-g-blue"><CategoryIcon name="AirVent" size={22} strokeWidth={1.8} /></i><span><b>AC repair</b><small>AC Service · Pune</small></span></div>
      <div className="bp-cal">
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <small key={i}>{d}</small>)}
        {days.map((d) => <span key={d} className={d === 14 ? 'bp-day' : d < 11 ? 'bp-past' : ''}>{d}{d === 14 && <span className="bp-tap" />}</span>)}
      </div>
      <div className="bp-note">Preferred date: <b>Saturday 14</b></div>
    </div>
    <div className="bp-btn">Continue</div>
  </>);
}

function Send() {
  return (<>
    <Top>Your booking</Top>
    <div className="bp-sheet">
      <div className="bp-fields">
        {[['Service', 'AC repair'], ['Preferred date', 'Saturday 14'], ['City', 'Pune'], ['Mobile number', '98765 43210'], ['Notes', 'Not cooling, 2nd floor']].map(([k, v], i) => <div key={k} style={{ '--n': i }}><small>{k}</small><b>{v}</b><Check size={14} strokeWidth={3} /></div>)}
      </div>
    </div>
    <div className="bp-btn">Send booking<span className="bp-tap" /></div>
  </>);
}

function Done() {
  return (
    <div className="bp-sheet bp-done">
      <span className="bp-ok"><Check size={38} strokeWidth={3} /></span>
      <b>Booking sent</b><small>Your reference</small><span className="bp-ref">VF-7K2M9QXA</span>
      <div className="bp-next">
        {[[Check, 'We have your booking'], [Phone, 'A professional calls to confirm'], [MapPin, 'They come to your door']].map(([Icon, t], i) => <div key={t} style={{ '--n': i }}><i><Icon size={13} strokeWidth={2.6} /></i>{t}</div>)}
      </div>
    </div>
  );
}
const SCREENS = [Choose, PickDate, Send, Done];

export default function BookingPhone() {
  const ref = useRef(null);
  const [step, setStep] = useState(0);
  const [seen, setSeen] = useState(false);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setPlaying(false);
    if (!('IntersectionObserver' in window)) { setSeen(true); return; }
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.3 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  const running = seen && playing;
  useEffect(() => {
    if (!running) return;
    const t = setTimeout(() => setStep((s) => (s + 1) % STEPS.length), STEPS[step].ms);
    return () => clearTimeout(t);
  }, [running, step]);

  const Screen = SCREENS[step];
  return (
    <div ref={ref} className="bp-slot" data-reveal="late">
      <div className={`bp-stage ${running ? '' : 'bp-paused'}`} aria-hidden="true">
        <div className="bp-phone">
          <div className="bp-screen">
            <div className="bp-status"><span>9:41</span><span><Signal size={13} strokeWidth={3} /><Wifi size={13} strokeWidth={2.6} /><BatteryMedium size={17} /></span></div>
            <div key={step} className="bp-view"><Screen /></div>
          </div>
          <span className="bp-island" />
        </div>
        <div className="bp-float bp-f1 is-on"><i><ShieldCheck size={19} /></i><span><em>Verified pro</em><b>AC technician</b><small>Background-checked</small></span></div>
        <div className={`bp-float bp-f2 ${step > 1 ? 'is-on' : ''}`}><i><CalendarCheck size={19} /></i><span><em>Date picked</em><b>Saturday 14</b><small>AC repair · Pune</small></span></div>
        <div className="bp-float bp-f3 is-on"><span><em>Step {step + 1} of {STEPS.length}</em><b>{STEPS[step].label}</b><span className="bp-meter"><span style={{ transform: `scaleX(${(step + 1) / STEPS.length})` }} /></span></span></div>
        <div className={`bp-float bp-f4 ${step > 2 ? 'is-on' : ''}`}><i><Check size={19} strokeWidth={2.6} /></i><span><em>Booking sent</em><b>VF-7K2M9QXA</b></span></div>
      </div>
      <div className="bp-steps" role="group" aria-label="How booking works, step by step">
        {STEPS.map((s, i) => <button key={s.name} type="button" aria-label={`Step ${i + 1}: ${s.label}`} aria-pressed={i === step} onClick={() => { setStep(i); setPlaying(false); }}>{s.name}</button>)}
        <button type="button" className="bp-play" aria-label={playing ? 'Pause the demo' : 'Play the demo'} onClick={() => setPlaying((p) => !p)}>{playing ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}</button>
      </div>
    </div>
  );
}
