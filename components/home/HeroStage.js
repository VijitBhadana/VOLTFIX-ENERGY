'use client';
import Image from 'next/image';
import { useEffect, useRef } from 'react';
import { whenIdle } from '@/lib/idle';
import layers from './hero-layers.json';

// The hero technician with the tools floating around him, cut out of the design image by
// design/build_assets.py. Every tool floats on its own slow swing (CSS); the motion that follows the pointer
// (stageMotion.js, with GSAP) is loaded once the page is up. Nothing moves for visitors who ask for reduced motion.
// float: how far it swings, in px, how much it turns, in degrees, and how long one way takes, in seconds.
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
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let stop = null, gone = false;
    const cancel = whenIdle(() => import('./stageMotion').then(({ moveStage }) => { if (!gone) stop = moveStage(root); }).catch(() => {}));
    return () => { gone = true; cancel(); stop?.(); };
  }, []);

  const t = layers.technician;
  return (
    <div ref={stage} className="stage">
      <div className="stage-glow" aria-hidden="true" />
      <div className="stage-layer" data-layer="technician" style={pos(t)}>
        <Image src="/img/hero/technician.webp" alt="A VoltFix technician in uniform, holding a toolbox" width={t.w} height={t.h} priority fetchPriority="high" sizes="(min-width: 1024px) 360px, 62vw" />
      </div>
      {TOOLS.map(({ id, depth, float: [y, turn, s] }, i) => {
        const l = layers[id];
        return (
          <div key={id} className="stage-layer stage-tool" data-layer={id} data-depth={depth} aria-hidden="true"
            style={{ ...pos(l), '--fy': `${y}px`, '--fr': `${turn}deg`, '--fd': `${s}s`, '--i': i }}>
            <div><Image src={`/img/hero/${id}.webp`} alt="" width={l.w} height={l.h} sizes="80px" /></div>
          </div>
        );
      })}
    </div>
  );
}
