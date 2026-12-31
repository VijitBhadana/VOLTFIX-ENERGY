'use client';
// Who is signed in, shared by every component (header, account page, booking form).
// The session itself is an HttpOnly cookie the browser sends with /api/* calls: JavaScript never
// sees it, so a script injected into the page could not steal it. This module only keeps the
// public profile that /api/auth/me returns.
import { useEffect, useSyncExternalStore } from 'react';
import { SESSION_HINT } from './site';

const LOADING = { status: 'loading', user: null, admin: false };
let state = LOADING;
const listeners = new Set();
let pending = null;
let changes = 0; // how often the user was set, so a slow /me answer cannot undo a login made meanwhile

// Leaves a note for the next page load, so the header knows what to keep a place for while the session is being
// checked (read by the small script in app/layout.js). It says only "someone was signed in here", and grants nothing.
function remember(member) {
  try { if (member) localStorage.setItem(SESSION_HINT, '1'); else localStorage.removeItem(SESSION_HINT); } catch { /* storage is blocked */ }
  document.documentElement.toggleAttribute('data-member', member);
}

/** `admin`: this browser is signed in to the admin panel (then there is no user). */
export function setUser(user, admin = false) {
  changes++;
  remember(!!user);
  state = { status: user ? 'in' : 'out', user: user || null, admin: !!admin };
  listeners.forEach((l) => l());
}

/** The session as known right now, for event handlers. Components use useSession(). */
export const getSession = () => state;

export function refreshSession() {
  const seen = changes;
  const answer = (user, admin) => { if (seen === changes) setUser(user, admin); };
  pending ||= fetch('/api/auth/me', { cache: 'no-store' })
    .then((r) => (r.ok ? r.json() : { user: null }))
    .then((d) => answer(d.user, d.admin))
    .catch(() => answer(null))
    .finally(() => { pending = null; });
  return pending;
}

/** { status: 'loading' | 'in' | 'out', user, admin } */
export function useSession() {
  const s = useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => listeners.delete(cb); },
    () => state,
    () => LOADING,
  );
  useEffect(() => { if (state.status === 'loading') refreshSession(); }, []);
  return s;
}

let openGate = null;
/** LoginGate registers itself here. */
export function onLoginAsked(open) { openGate = open; return () => { if (openGate === open) openGate = null; }; }
/** Opens the login window. `next`: the page sign-up leads back to. `onDone`: called after a login instead of going to `next`. */
export const askLogin = (next, onDone) => openGate?.({ next, onDone });

const OFFLINE = 'We could not reach the server. Check your connection and try again.';

/** POST JSON to the API. Never throws: { ok, status, data }. */
export async function post(path, body) {
  try {
    const res = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body ?? {}) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok && !data.error) data.error = 'Something went wrong. Please try again.';
    return { ok: res.ok, status: res.status, data };
  } catch {
    return { ok: false, status: 0, data: { error: OFFLINE } };
  }
}

/**
 * Ends the session, then loads the home page afresh: a full page load drops everything the app
 * held in memory about the account, and no page can race it with a redirect of its own.
 */
export async function logout(everywhere = false) {
  await post(everywhere ? '/api/auth/logout-all' : '/api/auth/logout');
  remember(false);
  window.location.replace('/');
}

/**
 * Where to go after signing in: a path on this site only. Refuses full URLs, "//other.site",
 * backslashes and any whitespace or control character (browsers drop tabs and newlines, so
 * "/\t/evil.com" would turn into "//evil.com"), and anything that resolves off this origin.
 */
export function safeNext(v, fallback = '/account') {
  if (typeof v !== 'string' || v.length > 500 || !v.startsWith('/') || /[\s\\\u0000-\u001f\u007f]/.test(v) || v.startsWith('//') || v.startsWith('/api/')) return fallback;
  try {
    const u = new URL(v, 'https://same.invalid');
    return u.origin === 'https://same.invalid' ? u.pathname + u.search + u.hash : fallback;
  } catch { return fallback; }
}

/** Moves focus to the first field the server flagged, after React has rendered the errors. */
export const focusFirstError = (form) => requestAnimationFrame(() => form?.querySelector('[aria-invalid="true"]')?.focus());
