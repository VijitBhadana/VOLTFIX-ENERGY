// Client-side analytics facade. Call track(name, props) from anywhere in the browser.
//
//  • First-party  → batched to /api/events (anonymous, cookieless, stored by the backend in PostgreSQL)
//                   A new event name must also be added to EVENT_NAMES in backend/src/analytics/events.schema.ts.
//  • Plausible    → cookieless, always on when NEXT_PUBLIC_PLAUSIBLE_DOMAIN is set
//  • Google GA4   → only after the visitor accepts the consent banner (Consent Mode v2)
//  • Honours the browser's Do-Not-Track setting: nothing is sent when DNT is on.
//
// Never put personal data (name, phone, email…) in props.
import { ANALYTICS } from '@/lib/site';

const CONSENT_KEY = 'vf_consent';
const SID_KEY = 'vf_sid';
const UTM_KEY = 'vf_utm';

// Our names → GA4 recommended event names
const GA_NAMES = { booking_submitted: 'generate_lead', electrician_applied: 'generate_lead', quote_click: 'select_item', calculator_completed: 'view_item' };

let queue = [];
let timer = null;
let memSid = null;
const errorBudget = { n: 0 };

const safe = (fn, fallback = null) => { try { return fn(); } catch { return fallback; } };
const isBrowser = () => typeof window !== 'undefined';
export const dnt = () => isBrowser() && (navigator.doNotTrack === '1' || window.doNotTrack === '1');

export function getConsent() { return isBrowser() ? safe(() => localStorage.getItem(CONSENT_KEY)) : null; }
export function setConsent(value) {
  safe(() => localStorage.setItem(CONSENT_KEY, value));
  if (isBrowser() && window.gtag) {
    window.gtag('consent', 'update', { analytics_storage: value === 'granted' ? 'granted' : 'denied' });
  }
  track('consent_choice', { choice: value });
}

function sessionId() {
  const make = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => (b % 36).toString(36)).join('');
  const s = safe(() => sessionStorage.getItem(SID_KEY));
  if (s) return s;
  const id = memSid || make();
  memSid = id;
  safe(() => sessionStorage.setItem(SID_KEY, id));
  return id;
}

/** Remember where the visitor came from for the whole tab session (UTM params or referrer host). */
export function attribution() {
  if (!isBrowser()) return {};
  const saved = safe(() => JSON.parse(sessionStorage.getItem(UTM_KEY) || 'null'));
  if (saved) return saved;
  const q = new URLSearchParams(location.search);
  let refHost = '';
  try { refHost = document.referrer ? new URL(document.referrer).hostname : ''; } catch {}
  if (refHost === location.hostname) refHost = '';
  const a = {
    source: (q.get('utm_source') || refHost || 'direct').slice(0, 60),
    medium: (q.get('utm_medium') || (refHost ? 'referral' : 'none')).slice(0, 40),
    campaign: (q.get('utm_campaign') || '').slice(0, 60),
  };
  safe(() => sessionStorage.setItem(UTM_KEY, JSON.stringify(a)));
  return a;
}

function flush(useBeacon = false) {
  clearTimeout(timer); timer = null;
  if (!queue.length) return;
  const events = queue.splice(0, 20);
  const body = JSON.stringify({ events });
  const sent = useBeacon && navigator.sendBeacon && safe(() => navigator.sendBeacon('/api/events', new Blob([body], { type: 'application/json' })), false);
  if (!sent) fetch('/api/events', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {});
  if (queue.length) timer = setTimeout(() => flush(false), 500);
}

if (isBrowser()) {
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(true); });
  window.addEventListener('pagehide', () => flush(true));
}

export function track(name, props = {}) {
  if (!isBrowser() || dnt()) return;
  // Only Core Web Vitals (+TTFB) are kept: FCP/FID were ~60% of all events and add nothing actionable.
  if (name === 'web_vital' && !['LCP', 'INP', 'CLS', 'TTFB'].includes(props.metric)) return;
  const clean = {};
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === '') continue;
    clean[k] = typeof v === 'string' ? v.slice(0, 200) : v;
  }

  if (ANALYTICS.firstParty) {
    if (queue.length < 50) queue.push({ name, path: location.pathname, sid: sessionId(), ts: Date.now(), props: clean });
    if (!timer) timer = setTimeout(() => flush(false), 2000);
  }
  if (ANALYTICS.plausible && window.plausible && name !== 'pageview') window.plausible(name, { props: clean });
  if (ANALYTICS.ga && window.gtag) {
    if (name === 'pageview') window.gtag('event', 'page_view', { page_path: location.pathname, page_location: location.href, page_title: document.title });
    else if (name !== 'web_vital') window.gtag('event', GA_NAMES[name] || name, { ...clean, ...(GA_NAMES[name] ? { original_event: name } : {}) });
  }
}

/** Report a handful of uncaught errors per page view, so regressions show up in the summary. */
export function installErrorTracking() {
  if (!isBrowser() || window.__vfErr) return;
  window.__vfErr = true;
  const report = (message, src) => { if (errorBudget.n++ < 5) track('js_error', { message: String(message || 'unknown').slice(0, 160), src: String(src || '').slice(0, 100) }); };
  window.addEventListener('error', (e) => report(e.message, e.filename));
  window.addEventListener('unhandledrejection', (e) => report(e.reason?.message || e.reason, 'promise'));
}
