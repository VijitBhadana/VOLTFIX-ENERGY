'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { whenIdle } from '@/lib/idle';

// Fade-and-rise for [data-reveal] blocks as they scroll into view (the brand-page pattern from
// 3d-trime/assets/brand-sections.html). Anything already on screen is shown at once, and the page
// is only marked "reveal-on" after that, so nothing visible ever blinks out.
// data-reveal="late" waits until about a third of the block is on screen, for motion worth seeing whole.
// [data-live] marks a block whose endless animations run only while it is on screen (globals.css).
const onScreen = (el) => { const r = el.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; };

export default function Reveal() {
  const pathname = usePathname();
  useEffect(settle, []);
  useEffect(() => {
    const root = document.documentElement;
    const els = [...document.querySelectorAll('[data-reveal]:not(.in)')];
    // What is inside a block that is not laid out yet (.later) is not on screen: measuring it would lay it out.
    const inView = (el) => { const later = el.closest('.later'); return (!later || onScreen(later)) && onScreen(el); };
    els.filter(inView).forEach((el) => el.classList.add('in'));
    root.classList.add('reveal-on');
    if (!('IntersectionObserver' in window)) { document.querySelectorAll('[data-reveal]').forEach((el) => el.classList.add('in')); document.querySelectorAll('[data-live]').forEach((el) => el.classList.add('on')); return; }
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting && e.intersectionRatio >= (e.target.dataset.reveal === 'late' ? 0.35 : 0.12)) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -8% 0px', threshold: [0.12, 0.35] });
    els.filter((el) => !el.classList.contains('in')).forEach((el) => io.observe(el));
    const live = new IntersectionObserver((entries) => entries.forEach((e) => e.target.classList.toggle('on', e.isIntersecting)));
    document.querySelectorAll('[data-live]').forEach((el) => live.observe(el));
    return () => { io.disconnect(); live.disconnect(); };
  }, [pathname]);
  return null;
}

// On the first page of a visit, the blocks marked .later (globals.css) are not laid out until the page is up. Then
// they are, one at a time, while the browser is idle: from there on every block has its real height, and a link to
// a section lands exactly. Pages opened afterwards are laid out in full from the start, and so is a first page whose
// address names a section (app/layout.js).
function settle() {
  const root = document.documentElement;
  if (root.hasAttribute('data-settled')) return;
  const done = () => root.setAttribute('data-settled', '');
  const blocks = [...document.querySelectorAll('.later')];
  let cancel = null;
  const next = () => {
    const el = blocks.shift();
    if (!el) { done(); return; }
    el.style.contentVisibility = 'visible';
    cancel = whenIdle(next, 500);
  };
  cancel = whenIdle(next);
  return () => cancel();
}
