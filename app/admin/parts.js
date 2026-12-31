// Small pieces the admin panel's lists and the person's sheet share.
import { Ban } from 'lucide-react';
import { when } from '@/lib/bookings';

export const mobile = (p = '') => p.replace(/^\+91(\d{5})(\d{5})$/, '+91 $1 $2');
/** "5 Jan 2027, 4:30 pm" */
export const stamp = (d) => (d ? new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : 'Never');

export const Banned = () => <span className="tag adm-banned"><Ban size={13} aria-hidden="true" /> Banned</span>;

export function BookingRow({ b, openUser }) {
  return (<li className="adm-row">
    <span className="font-medium text-white">{b.service}</span>
    {b.banned ? <Banned /> : <span className="tag capitalize">{b.status}</span>}
    <span className="adm-sub"><span>{b.ref}</span><span>{b.city}</span><span>For {when(b.date)}</span><span>Booked {stamp(b.createdAt)}</span>{b.company && <span>Installer: {b.company}</span>}</span>
    <span className="adm-sub">{openUser && b.userId ? <button type="button" className="text-link" onClick={() => openUser(b.userId)}>{b.name}</button> : <span>{b.name}</span>}<span>{mobile(b.phone)}</span><span>{b.email}</span></span>
    {b.notes && <span className="adm-sub">“{b.notes}”</span>}
  </li>);
}
