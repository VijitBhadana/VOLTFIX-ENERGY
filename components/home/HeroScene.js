'use client';
import { useEffect, useRef } from 'react';
import { whenIdle } from '@/lib/idle';
import { layoutScene, sceneEnd } from './sceneLayout';

// The hero's scroll scene (the 3d-trime skill's "sticky stage + scrubbed timeline", with a frame
// sequence scrubbed on a canvas). While the visitor scrolls the first screen away, the hero holds
// still and
//   1. the camera pushes in on the toolbox in the technician's hand, which hands over to the first
//      frame of the toolbox film (design/build_toolbox_film.py makes the frames); at first only the
//      box and a soft pool around it show, so he stays faintly in view around it;
//   2. the film's frame opens out to the whole picture and the film plays frame by frame with the
//      scroll: the camera keeps pushing in, the latches flip and the lid swings open, and light
//      comes up inside the tray;
//   3. the light in the tray gathers in one point, and a silk handkerchief is drawn out of it (cloth.js).
//      The next section (Our Services) is printed on it (sectionPainter.js). It opens fold by fold
//      until it covers the page and lies flat, and the real section takes its place unnoticed.
// The section after the scene is pulled up one screen, under the hero, so it is already in place
// when the cloth is swapped for it. A browser without WebGL 2 skips the cloth: the hero just fades.
// Without JavaScript, or for visitors who ask for reduced motion, none of this runs (and no frames are
// downloaded): the page is the plain hero followed by the sections.
//
// This component only gives the page the scene's length (sceneLayout.js). The animation (sceneEngine.js: GSAP,
// the film, the cloth) is a separate download, fetched once the page is up, or at the first sign of scrolling.
export default function HeroScene({ children }) {
  const ref = useRef(null);

  useEffect(() => {
    const root = ref.current;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    root.classList.add('is-live');
    layoutScene(root, sceneEnd('WebGL2RenderingContext' in window));
    const release = holdTarget(root);

    let stop = null, started = false, gone = false;
    const inputs = ['scroll', 'wheel', 'touchstart', 'keydown'];
    const start = async () => {
      if (started) return;
      started = true;
      inputs.forEach((e) => removeEventListener(e, start));
      try {
        const { startScene } = await import('./sceneEngine');
        if (gone) return;
        const end = await startScene(root);
        if (gone) end(); else stop = end;
      } catch { // the download failed: the page goes on without the scene
        if (!gone) root.classList.remove('is-live');
      }
    };
    inputs.forEach((e) => addEventListener(e, start, { passive: true }));
    const cancel = whenIdle(start);

    return () => {
      gone = true;
      release?.();
      cancel();
      inputs.forEach((e) => removeEventListener(e, start));
      stop?.();
      root.classList.remove('is-live');
    };
  }, []);

  return (
    <div ref={ref} className="hero-scene">
      <section className="hero hero-home !pb-0">
        {children}
        <div className="tb-scene" aria-hidden="true">
          <div className="tb-backdrop" />
          <div className="tb-box">
            <div className="tb-move">
              <div className="tb-fade">
                <div className="tb-dive">
                  <canvas className="tb-film" />
                </div>
              </div>
            </div>
          </div>
          <div className="tb-spark" />
          <canvas className="tb-cloth" />
        </div>
      </section>
      <div className="hero-scene-track" />
    </div>
  );
}

// A link such as /#how-it-works has sent the page to its section on the plain layout, and the
// browser may still be smooth-scrolling there (html has scroll-behavior: smooth). The scene has
// just made the page longer, so bring the section to the top and hold it there until it stays
// put for a few frames, or until the visitor scrolls. Returns a function that lets go.
function holdTarget(root) {
  let target = null;
  try { target = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch { /* malformed hash */ }
  if (!target || root.contains(target)) return null;
  const t0 = performance.now(), inputs = ['wheel', 'touchstart', 'keydown', 'pointerdown'];
  let frame = 0, still = 0;
  const release = () => { cancelAnimationFrame(frame); inputs.forEach((e) => removeEventListener(e, release)); };
  const hold = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const want = Math.min(max, window.scrollY + target.getBoundingClientRect().top);
    if (Math.abs(want - window.scrollY) > 1) { window.scrollTo({ top: want, behavior: 'instant' }); still = 0; } else still++;
    if (still < 12 && performance.now() - t0 < 2000) frame = requestAnimationFrame(hold); else release();
  };
  inputs.forEach((e) => addEventListener(e, release, { passive: true }));
  hold();
  return release;
}
