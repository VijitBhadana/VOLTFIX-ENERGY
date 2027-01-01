'use client';
import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { BriefcaseBusiness, LogOut, UserRound } from 'lucide-react';
import { logout } from '@/lib/auth';
import './profile-menu.css';

/** "Vijit Bhadana" → "VB", "vb" → "V". */
const initials = (name = '') => name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';

/**
 * The signed-in user's round badge in the header. It opens a small menu with the name and email,
 * Profile (the account page) and Log out. A disclosure: the menu follows the badge in tab order;
 * Esc closes it and puts focus back on the badge; a click elsewhere, tabbing away or a new page closes it.
 */
export default function ProfileMenu({ user }) {
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const root = useRef(null);
  const badge = useRef(null);
  const panel = useId();
  const pathname = usePathname();

  useEffect(() => { setOpen(false); }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const away = (e) => { if (!root.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') { setOpen(false); badge.current?.focus(); } };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const signOut = () => { setLeaving(true); logout(); };
  const mark = initials(user.name);

  return (
    // Tabbing to a control outside closes it. A blur to nothing (Safari does not focus clicked buttons) is left to the pointerdown check.
    <div ref={root} className="pm" onBlur={(e) => { if (open && e.relatedTarget && !root.current?.contains(e.relatedTarget)) setOpen(false); }}>
      <button ref={badge} type="button" className="pm-badge" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls={panel}
        aria-label={`Account menu for ${user.name}`} title={user.email} data-track="nav_click" data-track-label="profile_menu">
        <span aria-hidden="true">{mark}</span>
      </button>
      {open && <div id={panel} className="pm-panel">
        <div className="pm-who">
          <span className="pm-badge" aria-hidden="true">{mark}</span>
          <div><span className="pm-name">{user.name}</span><span className="pm-mail">{user.email}</span></div>
        </div>
        <Link href="/account" className="pm-item" onClick={() => setOpen(false)} data-track="nav_click" data-track-label="profile">
          <UserRound size={18} aria-hidden="true"/> Profile
        </Link>
        {user.role === 'pro' && <Link href="/work" className="pm-item" onClick={() => setOpen(false)} data-track="nav_click" data-track-label="my_jobs">
          <BriefcaseBusiness size={18} aria-hidden="true"/> My jobs
        </Link>}
        <button type="button" className="pm-item" onClick={signOut} disabled={leaving} data-track="nav_click" data-track-label="logout">
          <LogOut size={18} aria-hidden="true"/> {leaving ? 'Logging out…' : 'Log out'}
        </button>
      </div>}
    </div>
  );
}
