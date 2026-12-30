'use client';
import { useEffect, useRef, useState } from 'react';
import { getSession, refreshSession, useSession } from './auth';

/** "5 Jan 2027" */
export const when = (d) => { try { return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); } catch { return d; } };

/**
 * The bookings of the signed-in account: { rows, err }, with rows null until they are here. When someone was signed
 * in on this browser before, they are asked for together with the session instead of after it.
 */
export function useMyBookings() {
  const { status } = useSession();
  const [state, setState] = useState({ rows: null, err: null });
  const asked = useRef(false);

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

  return state;
}
