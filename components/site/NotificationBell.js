'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Bell } from 'lucide-react';
import { stamp } from '@/lib/bookings';
import { markRead, useNotifications } from '@/lib/notifications';
import './profile-menu.css';

// Where a message leads. The admin's go to a section of the panel, a professional's to My jobs, a customer's to the account.
const ADMIN = { application: 'applications', listed: 'applications', complaint: 'complaints' };
const WORK = new Set(['request', 'approved', 'rejected', 'cancelled', 'rated']);
const target = (n, admin) => (admin ? `/admin#${ADMIN[n.kind] || 'bookings'}` : WORK.has(n.kind) ? '/work' : '/account');

/** Bell with the number of unread messages, and the newest 20 in a panel. Opening it marks them as read. */
export default function NotificationBell({ admin = false }) {
  const { unread, rows, top } = useNotifications();
  const [open, setOpen] = useState(false);
  const [fresh, setFresh] = useState(0); // how many were unread when it was opened: they stay marked while it is
  const root = useRef(null), button = useRef(null);
  const panel = useId(), pathname = usePathname();

  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => { if (open && unread) { setFresh((n) => n + unread); markRead(); } }, [open, unread]);
  useEffect(() => {
    if (!open) { setFresh(0); return; }
    const away = (e) => { if (!root.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') { setOpen(false); button.current?.focus(); } };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', onKey); };
  }, [open]);

  return (<div ref={root} className="pm">
    <button ref={button} type="button" className="pm-badge pm-bell" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls={panel} aria-label={unread ? `Notifications, ${unread} new` : 'Notifications'}>
      <Bell size={18} aria-hidden="true" />{unread > 0 && <span className="pm-count" aria-hidden="true">{unread > 99 ? '99+' : unread}</span>}
    </button>
    <span className="sr-only-x" role="status">{unread ? `${unread} new notification${unread === 1 ? '' : 's'}` : ''}</span>
    {open && <div id={panel} className="pm-panel pm-news">
      <h2 className="pm-news-h">Notifications</h2>
      {rows.length ? <ul>{rows.map((n, i) => (<li key={n.id}>
        {/* a plain link: on the admin panel it switches the section by the address alone */}
        <a href={target(n, admin)} className="pm-note" onClick={() => setOpen(false)}>
          <b>{i < fresh && <><i aria-hidden="true" /><span className="sr-only-x">New: </span></>}{n.title}</b>{n.body && <span>{n.body}</span>}<small>{stamp(n.createdAt)}</small>
        </a></li>))}</ul>
        : <p className="hint p-3">{top === null ? 'Loading…' : 'Nothing here yet.'}</p>}
    </div>}
  </div>);
}
