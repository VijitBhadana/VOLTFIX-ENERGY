'use client';
import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import { Sk } from '@/components/ui/Skeleton';

// The phone that plays through a booking (BookingPhone.js) sits far down the home page, so it is loaded only when
// the visitor gets near it. Until then its outline stands here: same size, so nothing moves when it arrives.
function PhoneSkeleton() {
  return (<>
    <div className="bp-stage" aria-hidden="true">
      <div className="bp-phone"><div className="bp-screen bp-wait">
        <Sk className="h-6 w-28" /><Sk className="mt-3 h-9 w-full" />
        <span className="mt-4 grid grid-cols-4 gap-3">{[0, 1, 2, 3].map((i) => <Sk key={i} className="aspect-square !rounded-full" />)}</span>
        {[0, 1, 2].map((i) => <Sk key={i} className="mt-3 h-[72px] w-full !rounded-[19px]" />)}
      </div></div>
    </div>
    <div className="bp-steps" aria-hidden="true"><Sk className="h-11 w-[290px] !rounded-full min-[521px]:h-10" /></div>
  </>);
}
const BookingPhone = dynamic(() => import('./BookingPhone'), { ssr: false, loading: PhoneSkeleton });

export default function PhoneDemo() {
  const slot = useRef(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (!('IntersectionObserver' in window)) { setNear(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin: '900px 0px' });
    io.observe(slot.current);
    return () => io.disconnect();
  }, []);
  // The slot stays the same element throughout: Reveal.js watches it from the start.
  return <div ref={slot} className="bp-slot" data-reveal="late">{near ? <BookingPhone /> : <PhoneSkeleton />}</div>;
}
