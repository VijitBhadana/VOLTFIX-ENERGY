'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import Logo from './Logo';
import NotificationBell from './NotificationBell';
import ProfileMenu from './ProfileMenu';
import { logout, useSession } from '@/lib/auth';

// Header links from the design. "How It Works" and "About Us" are sections of the home page.
const nav = [['Home', '/'], ['Services', '/services'], ['How It Works', '/#how-it-works'], ['About Us', '/#about'], ['Contact', '#contact']];
const menu = [...nav.slice(0, 4), ['Compare solar installers', '/compare'], ['Solar subsidy calculator', '/calculator'], ['Join as a professional', '/work'], ['Contact', '#contact']];
const accountMenu = (user, admin) => (admin ? [['Admin panel', '/admin']] : user ? [...(user.role === 'pro' ? [['My jobs', '/work']] : []), ['Profile', '/account']] : [['Log in', '/login'], ['Sign up', '/signup']]);

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { status, user, admin } = useSession();
  const signedIn = status === 'in';
  const burger = useRef(null);

  useEffect(() => { setOpen(false); }, [pathname]);

  // Menu behaves like a dialog: Esc closes it, page scroll is locked, and focus returns to the button.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => { if (e.key === 'Escape') { setOpen(false); burger.current?.focus(); } };
    document.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; document.removeEventListener('keydown', onKey); };
  }, [open]);

  const current = (href) => (href === '/' ? pathname === '/' : href.startsWith('/') && !href.includes('#') && pathname.startsWith(href)) ? 'page' : undefined;

  return (<>
    <header className="site">
      <div className="wrap flex h-full items-center justify-between gap-2 sm:gap-4">
        <Link href="/" aria-label="VoltFix Energy home" className="flex h-11 shrink-0 items-center"><Logo /></Link>
        <nav aria-label="Primary" className="hidden items-center gap-5 lg:flex xl:gap-8">
          {nav.map(([l, h]) => <Link key={l} href={h} aria-current={current(h)} data-track="nav_click" data-track-label={l} className="nav-link">{l}</Link>)}
        </nav>
        <div className={`flex items-center ${signedIn || admin ? 'gap-1 sm:gap-3' : 'gap-2 min-[380px]:gap-3'}`}>
          {/* Log In / Sign Up as in the design; once signed in, a profile badge at the far right instead (its menu:
              Profile, Log out). While the session is being checked, a browser that was signed in last time shows the
              badge's outline (html[data-member], profile-menu.css), any other the buttons. */}
          {admin && <Link href="/admin" className="btn btn-ghost btn-sm hidden md:inline-flex">Admin panel</Link>}
          {!signedIn && !admin && <>
            <Link href="/login" data-track="nav_click" data-track-label="login" aria-current={current('/login')} className="nav-link for-guests hidden px-1 md:inline-flex">Log In</Link>
            <Link href="/signup" data-track="cta_click" data-track-label="nav_signup" data-track-where="header" className="btn btn-ghost btn-sm for-guests hidden md:inline-flex">Sign Up</Link>
          </>}
          <Link href="/book" data-track="cta_click" data-track-label="nav_book" data-track-where="header" className="btn btn-sm hidden sm:inline-flex">Book a Service</Link>
          {status === 'loading' && <span className="sk pm-wait" aria-hidden="true" />}
          {(signedIn || admin) && <NotificationBell admin={admin} />}
          {signedIn && <ProfileMenu user={user} />}
          <button ref={burger} type="button" className={`burger lg:hidden ${open ? 'open' : ''}`} onClick={() => setOpen(!open)} aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="site-menu"><span/><span/><span/></button>
        </div>
      </div>
    </header>
    <div id="site-menu" className={`overlay ${open ? 'open' : ''}`} aria-hidden={!open} {...(open ? {} : { inert: true })}>
      <div className="mx-auto w-full max-w-3xl">
        <nav aria-label="Menu">{[...menu.filter(([, h]) => h !== '/work' || !user), ...accountMenu(user, admin)].map(([l, h], i) => <Link key={l} href={h} data-track="nav_click" data-track-label={l} data-track-where="menu" onClick={() => setOpen(false)}><i>{String(i + 1).padStart(2, '0')}</i>{l}</Link>)}</nav>
        <Link href="/book" onClick={() => setOpen(false)} className="btn mt-8 w-full sm:hidden">Book a Service</Link>
        {(signedIn || admin) && <button type="button" className="btn btn-ghost mt-3 w-full" onClick={() => logout()}>Log out</button>}
      </div>
    </div>
  </>);
}
