// Rows of bookings, on the account page and under My bookings, and what stands in for them while they load.
import { Loading, Sk } from '@/components/ui/Skeleton';
import { isLive, statusOf, when } from '@/lib/bookings';

const ROW = 'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 border-t border-line py-3.5 first:border-t-0 first:pt-1';

export function BookingList({ rows }) {
  return (<ul>{rows.map((b) => (
    <li key={b.ref} className={ROW}>
      <span className="font-medium text-white">{b.service}</span>
      <span className={`tag self-start ${isLive(b) ? 'live' : ''}`}>{statusOf(b)}</span>
      <span className="col-span-2 text-[13.5px] leading-[22px] text-tx2">
        <span className="max-sm:block">{b.ref}</span><span className="max-sm:hidden"> · </span>{b.city} · {when(b.date)}
      </span>
    </li>
  ))}</ul>);
}

export function BookingListLoading({ n = 3 }) {
  return (<Loading label="Loading bookings…">{Array.from({ length: n }, (_, i) => (
    <div key={i} className={ROW}>
      <Sk className={`h-[18px] ${['w-40', 'w-28', 'w-36'][i % 3]}`} />
      <Sk className="h-[31px] w-[84px] rounded-full" />
      <span className="col-span-2 flex h-[44px] flex-col justify-around sm:h-[22px]">
        <Sk className="h-3 w-24 sm:hidden" /><Sk className="h-3 w-44 sm:w-64" />
      </span>
    </div>
  ))}</Loading>);
}
