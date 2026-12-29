'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

// Fade-and-rise for [data-reveal] blocks as they scroll into view (the brand-page pattern from
// 3d-trime/assets/brand-sections.html). Anything already on screen is shown at once, and the page
// is only marked "reveal-on" after that, so nothing visible ever blinks out.
// data-reveal="late" waits until about a third of the block is on screen, for motion worth seeing whole.
export default function Reveal() {
  const pathname = usePathname();
  useEffect(() => {
    const root = document.documentElement;
    const els = [...document.querySelectorAll('[data-reveal]:not(.in)')];
    const inView = (el) => { const r = el.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; };
    els.filter(inView).forEach((el) => el.classList.add('in'));
    root.classList.add('reveal-on');
    if (!('IntersectionObserver' in window)) { els.forEach((el) => el.classList.add('in')); return; }
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting && e.intersectionRatio >= (e.target.dataset.reveal === 'late' ? 0.35 : 0.12)) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -8% 0px', threshold: [0.12, 0.35] });
    els.filter((el) => !el.classList.contains('in')).forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [pathname]);
  return null;
}
