'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { getSession, refreshSession, useSession } from './auth';

/** "5 Jan 2027" */
export const when = (d) => { try { return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); } catch { return d; } };

/** "5 Jan 2027, 4:30 pm" */
export const stamp = (d) => (d ? new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : 'Never');
export const mobile = (p = '') => p.replace(/^\+91(\d{5})(\d{5})$/, '+91 $1 $2');
/** Today in India, YYYY-MM-DD. */
export const today = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);

const STATUS = { new: 'Finding a professional', accepted: 'Confirmed', arrived: 'Work started', completed: 'Completed', cancelled: 'Cancelled' };
/** How far a booking is, in words. Nobody can accept one whose day is over. */
export const statusOf = (b) => (b.status === 'new' && b.date < today() ? 'Nobody accepted' : STATUS[b.status] || b.status);
export const isLive = (b) => b.status === 'accepted' || b.status === 'arrived';

/**
 * The bookings of the signed-in account: { rows, err, reload }, with rows null until they are here. When someone was signed
 * in on this browser before, they are asked for together with the session instead of after it.
 */
export function useMyBookings() {
  const { status } = useSession();
  const [state, setState] = useState({ rows: null, err: null });
  const asked = useRef(false);

  // After an action, or when there is news about a booking: what is on screen stays until the answer is here.
  const reload = useCallback(async () => {
    const res = await fetch('/api/bookings/mine', { cache: 'no-store' }).catch(() => null);
    const d = res?.ok ? await res.json().catch(() => null) : null;
    if (d) setState({ rows: d.bookings || [], err: null });
  }, []);

  useEffect(() => {
    const likely = status === 'loading' && document.documentElement.hasAttribute('data-member');
    if (asked.current || (status !== 'in' && !likely)) return;
    asked.current = true;
    (async () => {
      const res = await fetch('/api/bookings/mine', { cache: 'no-store' }).catch(() => null);
      if (res?.status === 401) { // the session has ended: once that is known, the page sends the visitor to the login
        asked.current = false;
        if (getSession().status !== 'out') await refreshSession();
        if (getSession().status === 'in') setState({ rows: null, err: 'Could not load your bookings.' });
        return;
      }
      const d = await res?.json().catch(() => null);
      if (res?.ok && d) setState({ rows: d.bookings || [], err: null });
      else setState({ rows: null, err: res ? d?.error || 'Could not load your bookings.' : 'We could not reach the server. Check your connection and try again.' });
    })();
  }, [status]);

  return { ...state, reload };
}
