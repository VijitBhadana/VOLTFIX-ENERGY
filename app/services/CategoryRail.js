'use client';
import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, LayoutGrid } from 'lucide-react';
import CategoryIcon from '@/components/services/CategoryIcon';
import { categories } from '@/lib/catalog';

// One icon colour per category, so a chip can be spotted while the row slides past.
const TONES = ['#5ec8f2', '#5aa9ff', '#ffc53d', '#67d7ee', '#b794ff', '#ff9166', '#ffd24a', '#e8a868', '#ff7d7d', '#7fa8ff', '#f2a65a', '#ff86bd', '#53d6b5', '#d59bff', '#ff8a5c', '#6fcf97', '#6cc4ff', '#8bdc65'];

// The sticky row of category chips: arrow buttons on both sides instead of a scrollbar (phones: it is
// swiped), and the chip of the section on screen is highlighted and kept in view.
export default function CategoryRail({ onPick }) {
  const rail = useRef(null);
  const picked = useRef(false); // a chip was clicked: keep it lit until the visitor scrolls on their own
  const [active, setActive] = useState('all');
  const [ends, setEnds] = useState({ left: false, right: true });

  useEffect(() => {
    const el = rail.current;
    const measure = () => {
      const left = el.scrollLeft > 4, right = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
      setEnds((e) => (e.left === left && e.right === right ? e : { left, right }));
    };
    measure();
    el.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);
    return () => { el.removeEventListener('scroll', measure); window.removeEventListener('resize', measure); };
  }, []);

  useEffect(() => {
    let frame = 0;
    const spy = () => {
      frame = 0;
      if (picked.current) return;
      const on = categories.map((c) => document.getElementById(c.slug)).filter(Boolean);
      const line = on.length ? parseFloat(getComputedStyle(on[0]).scrollMarginTop) + 8 : 0; // where a jump to a section puts it: just under this bar
      const atEnd = window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      const now = atEnd ? on.at(-1) : on.filter((s) => s.getBoundingClientRect().top <= line).at(-1);
      setActive(now ? now.id : 'all');
    };
    const onScroll = () => { frame ||= requestAnimationFrame(spy); };
    const release = () => { picked.current = false; };
    const inputs = ['wheel', 'touchmove', 'keydown', 'pointerdown'];
    spy();
    window.addEventListener('scroll', onScroll, { passive: true });
    inputs.forEach((e) => window.addEventListener(e, release, { passive: true }));
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', onScroll); inputs.forEach((e) => window.removeEventListener(e, release)); };
  }, []);

  // bring the lit chip to the middle of the row (scrollIntoView would move the page as well)
  useEffect(() => {
    const el = rail.current, chip = el.querySelector('[aria-current]');
    if (chip) el.scrollTo({ left: chip.offsetLeft - (el.clientWidth - chip.offsetWidth) / 2 });
  }, [active]);

  const slide = (dir) => rail.current.scrollBy({ left: dir * rail.current.clientWidth * 0.75 });
  const pick = (slug) => (e) => { picked.current = true; setActive(slug); onPick(e, slug); };
  const chip = (slug, name, icon) => <a key={slug} href={`#${slug}`} onClick={pick(slug)} className="rail-chip" aria-current={active === slug ? 'true' : undefined}>{icon}{name}</a>;

  return (
    <div className="rail">
      <button type="button" className="rail-arrow" onClick={() => slide(-1)} disabled={!ends.left} aria-label="Show previous categories"><ChevronLeft size={20} aria-hidden="true" /></button>
      <nav ref={rail} aria-label="Categories" className="rail-track" data-left={ends.left || undefined} data-right={ends.right || undefined}>
        {chip('all', 'All', <LayoutGrid size={17} aria-hidden="true" />)}
        {categories.map((c, i) => chip(c.slug, c.name, <span className="rail-icon" style={{ color: TONES[i % TONES.length] }}><CategoryIcon name={c.icon} size={18} strokeWidth={1.9} /></span>))}
      </nav>
      <button type="button" className="rail-arrow" onClick={() => slide(1)} disabled={!ends.right} aria-label="Show more categories"><ChevronRight size={20} aria-hidden="true" /></button>
    </div>
  );
}
