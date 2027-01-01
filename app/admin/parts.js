// Small pieces the admin panel's lists and the person's sheet share.
import { Ban } from 'lucide-react';
import { Rating } from '@/components/ui/Stars';
import { isLive, mobile, stamp, statusOf, when } from '@/lib/bookings';

export { mobile, stamp };
const Person = ({ id, name, open }) => (open && id ? <button type="button" className="text-link" onClick={() => open(id)}>{name}</button> : <span>{name}</span>);

export const Banned = () => <span className="tag adm-banned"><Ban size={13} aria-hidden="true" /> Banned</span>;

export function BookingRow({ b, openUser }) {
  return (<li className="adm-row">
    <span className="font-medium text-white">{b.service}</span>
    {b.banned ? <Banned /> : <span className={`tag ${isLive(b) ? 'live' : ''}`}>{statusOf(b)}</span>}
    <span className="adm-sub"><span>{b.ref}</span><span>{b.city}</span><span>For {when(b.date)}</span><span>Booked {stamp(b.createdAt)}</span>{b.company && <span>Installer: {b.company}</span>}<span>{b.payment === 'paid' ? 'Paid online' : b.payment === 'refunded' ? 'Refunded' : 'Not charged'}</span></span>
    <span className="adm-sub"><Person id={b.userId} name={b.name} open={openUser} /><span>{mobile(b.phone)}</span><span>{b.email}</span>{b.address && <span>{b.address}</span>}</span>
    {b.proName && <span className="adm-sub"><span>Professional:</span><Person id={b.proId} name={b.proName} open={openUser} />{b.acceptedAt && <span>Accepted {stamp(b.acceptedAt)}</span>}{b.arrivedAt && <span>Arrived {stamp(b.arrivedAt)}</span>}{b.completedAt && <span>Completed {stamp(b.completedAt)}</span>}{b.stars && <Rating stars={b.stars} />}</span>}
    {b.comment && <span className="adm-sub">Rating: “{b.comment}”</span>}
    {b.notes && <span className="adm-sub">“{b.notes}”</span>}
  </li>);
}

/** `onResolve`: shows the button that closes an open complaint. */
export function ComplaintRow({ c, openUser, onResolve }) {
  return (<li className="adm-row">
    <span className="font-medium text-white">About {c.proName || 'a deleted account'}</span>
    <span className={`tag ${c.status === 'open' ? 'adm-banned' : ''}`}>{c.status === 'open' ? 'Open' : 'Resolved'}</span>
    <span className="col-span-2 text-[15px]">“{c.message}”</span>
    <span className="adm-sub"><span>From</span><Person id={c.userId} name={c.name} open={openUser} /><span>{c.service}, {c.city}</span><span>{c.ref}</span><span>{stamp(c.createdAt)}</span></span>
    {onResolve && <span className="col-span-2 mt-2 flex flex-wrap gap-3">{c.proId && openUser && <button type="button" className="btn btn-ghost btn-sm" onClick={() => openUser(c.proId)}>Open {c.proName.split(' ')[0]}</button>}{c.status === 'open' && <button type="button" className="btn btn-sm" onClick={() => onResolve(c.id)}>Mark as resolved</button>}</span>}
  </li>);
}

const LISTING = { new: ['Waiting for approval', ''], approved: ['Listed', 'live'], rejected: ['Turned down', 'adm-banned'] };
export const Listing = ({ status }) => (LISTING[status] ? <span className={`tag ${LISTING[status][1]}`}>{LISTING[status][0]}</span> : <span className="tag">No application yet</span>);

/** What an application says, the same in the list and in the person's sheet. */
export function ApplicationDetails({ a }) {
  return (<>
    <span className="adm-sub"><span>{a.city}</span><span>{a.experience} year{a.experience === 1 ? '' : 's'}</span>{a.license && <span>Licence {a.license}</span>}{a.status === 'approved' && <span>{a.available ? 'Taking new jobs' : 'Not taking jobs now'}</span>}</span>
    {a.services.length > 0 && <details className="adm-sub"><summary>{a.services.length} service{a.services.length === 1 ? '' : 's'}: {a.services.slice(0, 3).join(', ')}{a.services.length > 3 ? '…' : ''}</summary><p>{a.services.join(', ')}</p></details>}
    {a.skills && <span className="adm-sub">“{a.skills}”</span>}
  </>);
}
