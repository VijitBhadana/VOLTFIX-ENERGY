'use client';
import Image from 'next/image';
import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import layers from './hero-layers.json';

// The hero technician with the tools floating around him, cut out of the design image by
// design/build_assets.py. Motion (GSAP, after the 3d-trime "hero" and "exploded view" recipes):
//  * idle: every tool floats on its own slow yoyo;
//  * pointer anywhere over the stage: each tool shifts and tilts in x, y and 3D by its depth, and
//    tools near the pointer are pushed away from it;
//  * pointer on the technician: the tools spread outward (an exploded view) and the glow swells;
//  * touch: a tap on the stage plays the spread once.
// Nothing moves for visitors who ask for reduced motion.
const TOOLS = [
  { id: 'wrench', depth: 1.25, float: [-9, 5, 2.8] },
  { id: 'screwdriver', depth: 0.85, float: [8, -4, 3.3] },
  { id: 'pliers', depth: 1.05, float: [-7, 6, 3.0] },
  { id: 'house', depth: 1.35, float: [9, -5, 3.6] },
  { id: 'toolbox', depth: 0.95, float: [-8, 4, 3.1] },
];

const pos = (l) => ({ left: `${l.left}%`, top: `${l.top}%`, width: `${l.width}%` });

export default function HeroStage() {
  const stage = useRef(null);

  useEffect(() => {
    const root = stage.current;
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      const tech = root.querySelector('[data-layer="technician"]');
      const glow = root.querySelector('.stage-glow');
      const tools = TOOLS.map((t) => {
        const el = root.querySelector(`[data-layer="${t.id}"]`);
        const q = (prop, duration = 0.9) => gsap.quickTo(el, prop, { duration, ease: 'power3.out' });
        return { ...t, el, x: q('x'), y: q('y'), z: q('z'), r: q('rotation'), rx: q('rotationX', 1.1), ry: q('rotationY', 1.1) };
      });
      // quickTo needs single properties, so a uniform scale is two setters (scaleX + scaleY)
      const scaler = (el, duration) => { const sx = gsap.quickTo(el, 'scaleX', { duration, ease: 'power3.out' }), sy = gsap.quickTo(el, 'scaleY', { duration, ease: 'power3.out' }); return (v) => { sx(v); sy(v); }; };
      const techQ = { x: gsap.quickTo(tech, 'x', { duration: 1.2, ease: 'power3.out' }), rx: gsap.quickTo(tech, 'rotationX', { duration: 1.2, ease: 'power3.out' }), ry: gsap.quickTo(tech, 'rotationY', { duration: 1.2, ease: 'power3.out' }), s: scaler(tech, 0.8) };
      const glowQ = { x: gsap.quickTo(glow, 'x', { duration: 1.4, ease: 'power3.out' }), y: gsap.quickTo(glow, 'y', { duration: 1.4, ease: 'power3.out' }), s: scaler(glow, 0.9), o: gsap.quickTo(glow, 'opacity', { duration: 0.9, ease: 'power2.out' }) };
      gsap.set(tech, { transformOrigin: '50% 100%' });
      gsap.set(glow, { opacity: 0.85 });

      // idle float on the inner wrapper, so it never fights the pointer transforms on the outer one
      tools.forEach((t, i) => {
        const [y, r, d] = t.float;
        gsap.to(t.el.firstElementChild, { y, rotation: r, duration: d, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: i * 0.25 });
      });

      // geometry, in stage pixels (offset* ignores transforms, so it stays the resting layout)
      let box = null;
      const measure = () => {
        const W = root.offsetWidth, H = root.offsetHeight;
        const center = (el) => ({ cx: el.offsetLeft + el.offsetWidth / 2, cy: el.offsetTop + el.offsetHeight / 2 });
        const body = { x0: tech.offsetLeft + tech.offsetWidth * 0.12, x1: tech.offsetLeft + tech.offsetWidth * 0.86, y0: tech.offsetTop, y1: tech.offsetTop + tech.offsetHeight };
        box = { W, H, body, ...center(tech), tools: tools.map((t) => center(t.el)) };
      };

      const state = { nx: 0, ny: 0, lx: null, ly: null, spread: 0, onBody: false };
      const apply = () => {
        if (!box) measure();
        const { W, H } = box, R = W * 0.3;
        tools.forEach((t, i) => {
          const { cx, cy } = box.tools[i];
          const ox = cx - box.cx, oy = cy - box.cy, ol = Math.hypot(ox, oy) || 1, side = Math.sign(ox) || 1;
          let push = 0, px = 0, py = 0;
          if (state.lx !== null) {
            const dx = cx - state.lx, dy = cy - state.ly, dist = Math.hypot(dx, dy) || 1;
            if (dist < R) { push = (1 - dist / R) ** 2; px = (dx / dist) * push * 44; py = (dy / dist) * push * 44; }
          }
          const sp = state.spread, d = t.depth;
          t.x(state.nx * 26 * d + (ox / ol) * sp * 48 + px);
          t.y(state.ny * 20 * d + (oy / ol) * sp * 48 + py);
          t.r(state.nx * 9 * d * side + sp * 16 * side + push * 18 * Math.sign(px || side));
          t.ry(state.nx * 24 * d);
          t.rx(-state.ny * 20 * d);
          t.z(sp * 46 * d + push * 70); // toward the viewer: the third axis
        });
        techQ.x(state.nx * 7); techQ.ry(state.nx * 6); techQ.rx(-state.ny * 3); techQ.s(1 + state.spread * 0.015);
        glowQ.x(state.nx * 28); glowQ.y(state.ny * 18); glowQ.s(1 + state.spread * 0.14); glowQ.o(0.85 + state.spread * 0.15);
      };
      const setSpread = (v, duration = 0.7) => gsap.to(state, { spread: v, duration, ease: 'power3.out', overwrite: true, onUpdate: apply });

      const onMove = (e) => {
        if (e.pointerType === 'touch') return;
        // while the scroll scene zooms in (components/home/HeroScene.js) the stage holds still
        if (root.closest('[data-zooming]')) { if (state.lx !== null) onLeave(); return; }
        if (!box) measure();
        const r = root.getBoundingClientRect();
        state.lx = e.clientX - r.left; state.ly = e.clientY - r.top;
        state.nx = gsap.utils.clamp(-1.2, 1.2, (state.lx - box.W / 2) / (box.W / 2));
        state.ny = gsap.utils.clamp(-1.2, 1.2, (state.ly - box.H / 2) / (box.H / 2));
        const b = box.body, onBody = state.lx > b.x0 && state.lx < b.x1 && state.ly > b.y0 && state.ly < b.y1;
        if (onBody !== state.onBody) { state.onBody = onBody; setSpread(onBody ? 1 : 0); }
        apply();
      };
      const onLeave = () => { Object.assign(state, { nx: 0, ny: 0, lx: null, ly: null, onBody: false }); setSpread(0, 0.9); apply(); };
      const onTap = (e) => {
        if (e.pointerType !== 'touch') return;
        gsap.timeline({ onUpdate: apply }).to(state, { spread: 1, duration: 0.45, ease: 'power3.out' }).to(state, { spread: 0, duration: 1, ease: 'power3.inOut', delay: 0.5 });
      };
      const onResize = () => { box = null; };

      const zone = root.parentElement; // the whole right column reacts, not just the image box
      zone.addEventListener('pointermove', onMove);
      zone.addEventListener('pointerleave', onLeave);
      root.addEventListener('pointerdown', onTap);
      window.addEventListener('resize', onResize);

      // one gentle spread on arrival, so it is clear the scene is alive
      gsap.timeline({ delay: 0.6, onUpdate: apply }).to(state, { spread: 0.55, duration: 0.8, ease: 'power2.out' }).to(state, { spread: 0, duration: 1.1, ease: 'power2.inOut' });

      return () => {
        zone.removeEventListener('pointermove', onMove);
        zone.removeEventListener('pointerleave', onLeave);
        root.removeEventListener('pointerdown', onTap);
        window.removeEventListener('resize', onResize);
      };
    }, root);
    return () => ctx.revert();
  }, []);

  const t = layers.technician;
  return (
    <div ref={stage} className="stage">
      <div className="stage-glow" aria-hidden="true" />
      <div className="stage-layer" data-layer="technician" style={pos(t)}>
        <Image src="/img/hero/technician.webp" alt="A VoltFix technician in uniform, holding a toolbox" width={t.w} height={t.h} priority sizes="(min-width: 1024px) 360px, 62vw" />
      </div>
      {TOOLS.map(({ id }) => {
        const l = layers[id];
        return (
          <div key={id} className="stage-layer stage-tool" data-layer={id} style={pos(l)} aria-hidden="true">
            <div><Image src={`/img/hero/${id}.webp`} alt="" width={l.w} height={l.h} sizes="80px" /></div>
          </div>
        );
      })}
    </div>
  );
}
