import { CalendarCheck, ShieldCheck, Sparkles } from 'lucide-react';

const points = [
  [CalendarCheck, 'All your bookings in one place', 'See every service you booked, its status and date, on any device.'],
  [Sparkles, 'Book faster', 'Your name, phone and email are filled in for you.'],
  [ShieldCheck, 'Your account stays yours', 'Codes by email, passwords stored only as strong hashes, and you can sign out every device at once.'],
];

/** Two columns on desktop: why an account helps (left), the form card (right). Used by the layout.js of each route, so it stands while the form loads. */
export default function AuthShell({ eyebrow, heading, children }) {
  return (<main id="main" tabIndex={-1}><section className="page-top pb-20"><div className="wrap">
    <div className="auth-shell">
      <div className="hidden lg:block lg:pt-6">
        <span className="eyebrow">{eyebrow}</span>
        <h2 className="mt-5 max-w-[520px] text-[clamp(30px,3.4vw,40px)] leading-[1.2]">{heading}</h2>
        <ul className="auth-points max-w-[480px]">{points.map(([Icon, t, d]) => <li key={t}><Icon size={22} aria-hidden="true"/><span><strong>{t}</strong>{d}</span></li>)}</ul>
      </div>
      <div className="auth-card">{children}</div>
    </div>
  </div></section></main>);
}
