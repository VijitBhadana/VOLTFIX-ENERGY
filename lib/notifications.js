'use client';
// The bell (components/site/NotificationBell.js): messages for the signed-in account, or for the admin.
// One poll for the whole page, every half minute while the tab is on screen and at once when it comes back.
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { refreshSession, useSession } from './auth';

const EVERY = 30_000;
const EMPTY = { unread: 0, rows: [], top: null, tick: 0 }; // top: id of the newest one, null = not asked yet
let state = EMPTY, path = null, users = 0, timer = null;
const listeners = new Set();
const set = (next) => { state = next; listeners.forEach((l) => l()); };

async function load() {
  const from = path;
  if (!from || document.hidden) return;
  const res = await fetch(from, { cache: 'no-store' }).catch(() => null);
  if (from !== path) return; // signed out, or in as somebody else, meanwhile
  if (res?.status === 401) { refreshSession(); return; }
  const d = res?.ok ? await res.json().catch(() => null) : null;
  if (d && from === path) set({ unread: d.unread, rows: d.rows, top: d.rows[0]?.id || '0', tick: state.tick + 1 });
}
const onShow = () => { if (!document.hidden) load(); };

function watch(p) {
  if (p !== path) { path = p; set(EMPTY); }
  if (users++ === 0) { timer = setInterval(load, EVERY); document.addEventListener('visibilitychange', onShow); }
  if (state === EMPTY) load();
  return () => { if (--users === 0) { clearInterval(timer); document.removeEventListener('visibilitychange', onShow); } };
}

/** { unread, rows, top, tick } */
export function useNotifications() {
  const { status, admin } = useSession();
  const p = admin ? '/api/admin/notifications' : status === 'in' ? '/api/notifications' : null;
  useEffect(() => (p ? watch(p) : undefined), [p]);
  return useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb); }, () => state, () => EMPTY);
}

/** Calls `fn` when something new has arrived (`always`: after every poll), so the page behind it can reload. */
export function useNews(fn, always = false) {
  const { top, tick } = useNotifications();
  const seen = useRef(null), call = useRef(fn);
  call.current = fn;
  const now = top === null ? null : always ? tick : top;
  useEffect(() => { if (now === null) return; if (seen.current !== null && seen.current !== now) call.current(); seen.current = now; }, [now]);
}

export async function markRead() {
  if (!state.unread || !state.top) return;
  const upTo = state.top;
  set({ ...state, unread: 0 });
  await fetch(`${path}/read`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ upTo }) }).catch(() => null);
}
