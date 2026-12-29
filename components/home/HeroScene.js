'use client';
import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import scene from './toolbox-scene.json';
import { createFrameFilm } from './frameFilm';
import { createCloth } from './cloth';
import { paintSection } from './sectionPainter';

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
// when the cloth is swapped for it. A browser without WebGL 2 skips the cloth: the hero just fades. Without JavaScript, or for visitors who ask for reduced motion, none of
// this runs (and no frames are downloaded): the page is the plain hero followed by the sections.

const NAV = 76; // height of the fixed header (header.site)
// Times below are in units of UNIT screen heights of scrolling. The scene lasts until the cloth is flat.
const UNIT = 2.6;
const CLOTH = [0.765, 1.34]; // the handkerchief comes out of the light and covers the page
const PLAIN_END = 0.86; // where the scene ends without it
const ZOOM = 0.24; // the push-in onto his toolbox
// While the film takes over from his toolbox, only the box and a soft pool around it show and the
// backdrop holds at about half, so the technician stays faintly in view around it. Then the film's
// frame opens out to the whole picture (IRIS) as the backdrop closes in (DIM).
const IRIS = [0.22, 0.38]; // the film's frame opens out
const DIM = [[0.04, 0], [0.14, 0.5], [0.24, 0.6], [0.38, 1]]; // the backdrop: [time, opacity]
const FILM = [0.22, 0.76]; // the film plays, first frame to last
const GLOW = [44, 68]; // the light in the tray comes up between these frames, as the lid opens
const RATIO = scene.canvas.height / scene.canvas.width;
const LAST = scene.count - 1;
const origin = ([x, y]) => `${x}% ${y}%`;
const ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// an ease that passes smoothly through [time, value] points (still one tween, so it plays both ways)
const through = (pts) => (t) => {
  const p = pts[0][0] + t * (pts[pts.length - 1][0] - pts[0][0]);
  let i = 1;
  while (i < pts.length - 1 && p > pts[i][0]) i++;
  return pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * ease(pts[i - 1][0], pts[i][0], p);
};

// The smallest frame set that is sharp enough for the canvas (saving data: always the smallest).
function frameWidth(cssWidth) {
  const need = cssWidth * Math.min(window.devicePixelRatio || 1, 1.5);
  if (navigator.connection?.saveData) return scene.widths[0];
  return scene.widths.find((w) => w >= need * 0.9) || scene.widths[scene.widths.length - 1];
}

export default function HeroScene({ children }) {
  const ref = useRef(null);

  useEffect(() => {
    const root = ref.current;
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const $ = (s) => root.querySelector(s);
    const hero = $('.hero'), copy = $('[data-hero-copy]'), col = $('[data-hero-stage]'), stage = $('.stage'), tech = $('[data-layer="technician"]'), box = $('.tb-box'), canvas = $('.tb-film'), silk = $('.tb-cloth');
    const ctx = canvas?.getContext('2d');
    if (!hero || !copy || !col || !stage || !tech || !box || !ctx) return;
    gsap.registerPlugin(ScrollTrigger);
    root.classList.add('is-live');
    const next = root.nextElementSibling;
    const cloth = next && silk ? createCloth(silk) : null;
    const end = cloth ? CLOTH[1] : PLAIN_END;
    const tools = [...root.querySelectorAll('.stage-tool img')];

    // ── the film on the canvas ──
    // the timeline moves these: frame (fractions blend two neighbouring frames) and iris (0: only the
    // box and a soft pool around it, 1: the whole picture)
    const play = { frame: 0, iris: 0 };
    let film = null, fades = null, shown = null;
    const paint = () => {
      if (!film || !fades) return;
      const f = Math.min(LAST, Math.max(0, play.frame)), i = Math.floor(f), t = f - i;
      film.focus(Math.round(f));
      const a = film.get(i) || film.nearest(i);
      const b = t > 0.02 && a === film.get(i) ? film.get(i + 1) : null;
      if (!a || (shown && shown.f === f && shown.a === a && shown.b === b && shown.w === canvas.width && shown.o === play.iris)) return;
      shown = { f, a, b, w: canvas.width, o: play.iris };
      const W = canvas.width, H = canvas.height;
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(a.img, 0, 0, W, H);
      if (b) { ctx.globalAlpha = t; ctx.drawImage(b.img, 0, 0, W, H); ctx.globalAlpha = 1; }
      // light in the tray, following it from frame to frame (the build script tracks it by the latches)
      const glow = ease(GLOW[0], GLOW[1], f);
      if (glow > 0) {
        const p = scene.tray[i], q = scene.tray[Math.min(LAST, i + 1)], at = (k) => p[k] + (q[k] - p[k]) * t;
        const r = (at(2) / 100) * W * 0.62;
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.translate((at(0) / 100) * W, (at(1) / 100) * H);
        ctx.rotate(-0.14);
        ctx.scale(1, 0.36);
        const light = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
        light.addColorStop(0, `rgba(185,255,210,${0.8 * glow})`);
        light.addColorStop(0.4, `rgba(70,205,120,${0.45 * glow})`);
        light.addColorStop(1, 'rgba(25,110,60,0)');
        ctx.fillStyle = light;
        ctx.fillRect(-r, -r, 2 * r, 2 * r);
        ctx.restore();
      }
      // soft edges: the frame melts into the backdrop wherever it ends on screen
      ctx.globalCompositeOperation = 'destination-out';
      if (play.iris < 1) irisOut(1 - play.iris, W, H);
      fades.forEach(([fill, x, y, w, h]) => { ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); });
      ctx.globalCompositeOperation = 'source-over';
    };
    // The iris, closed by k (1: around the box in the first frame, 0: open to the canvas edges). It
    // clears the film outside a window with wide soft edges, so what is behind shows around the box.
    const SOFT = [1, 0.86, 0.5, 0.14, 0];
    const clear = (x0, y0, x1, y1, x, y, w, h) => {
      if (w <= 0 || h <= 0) return;
      const fill = ctx.createLinearGradient(x0, y0, x1, y1);
      SOFT.forEach((v, n) => fill.addColorStop(n / (SOFT.length - 1), `rgba(0,0,0,${v})`));
      ctx.fillStyle = fill;
      ctx.fillRect(x, y, w, h);
    };
    const irisOut = (k, W, H) => {
      const bx = scene.box, x0 = (bx.left / 100) * W, x1 = (bx.right / 100) * W, y0 = (bx.top / 100) * H, y1 = (bx.bottom / 100) * H;
      const u = y1 - y0; // the box's height sizes the pool around it
      const left = k * (x0 - 0.08 * u), right = W - k * (W - x1 - 0.08 * u);
      const top = k * (y0 - 0.05 * u), bottom = H - k * (H - y1 - 0.06 * u);
      const sx = 0.4 * u, sy = 0.3 * u; // how soft the window's edges are
      clear(left - sx, 0, left, 0, 0, 0, left, H);
      clear(right + sx, 0, right, 0, right, 0, W - right, H);
      clear(0, top - sy, 0, top, 0, 0, W, top);
      clear(0, bottom + sy, 0, bottom, 0, bottom, W, H - bottom);
    };
    const makeFades = () => {
      const W = canvas.width, H = canvas.height, side = W * 0.09, top = H * 0.06, bottom = H * 0.08;
      const band = (x0, y0, x1, y1) => {
        const fill = ctx.createLinearGradient(x0, y0, x1, y1);
        fill.addColorStop(0, 'rgba(0,0,0,1)');
        fill.addColorStop(0.45, 'rgba(0,0,0,0.38)');
        fill.addColorStop(1, 'rgba(0,0,0,0)');
        return fill;
      };
      fades = [
        [band(0, 0, side, 0), 0, 0, side, H],
        [band(W, 0, W - side, 0), W - side, 0, side, H],
        [band(0, 0, 0, top), 0, 0, W, top],
        [band(0, H, 0, H - bottom), 0, H - bottom, W, bottom],
      ];
    };

    // ── the handkerchief ──
    const veil = { p: 0 }; // moved by the timeline: 0 inside the light, 1 flat over the page
    const picture = document.createElement('canvas');
    const slots = next ? [...next.querySelectorAll('.svc-slot')] : [];
    let ticking = false, repaint = 0;
    const drawCloth = () => cloth?.draw(veil.p, performance.now() / 1000, g.vw, g.vh, g.sx, g.sy);
    // it keeps swaying a little while the visitor pauses, so it runs on the clock as long as it shows
    const sway = () => {
      if (veil.p <= 0 || veil.p >= 1) { gsap.ticker.remove(sway); ticking = false; }
      drawCloth();
    };
    const moveCloth = () => {
      if (!cloth || ticking) return;
      if (veil.p > 0 && veil.p < 1) { ticking = true; gsap.ticker.add(sway); } else drawCloth();
    };
    // Print the next section on it. The cards on its first screen arrive on the cloth, so they are
    // simply in place (.on-cloth in globals.css); the rows below still slide in from the sides.
    const print = () => {
      if (!cloth || !g.vw) return;
      const top = next.getBoundingClientRect().top;
      slots.forEach((el) => {
        const r = el.getBoundingClientRect();
        el.classList.toggle('on-cloth', (top + g.vh - r.top) / r.height > 0.35);
      });
      const open = root.hasAttribute('data-open');
      picture.width = Math.min(silk.width, cloth.maxSize); picture.height = Math.min(silk.height, cloth.maxSize);
      const waiting = paintSection(next, picture, g.vw, g.vh,
        (el) => el.classList.contains('svc-slot') && !el.classList.contains('on-cloth') && !(open && el.classList.contains('in')));
      waiting.forEach((img) => img.addEventListener('load', printSoon, { once: true }));
      cloth.wear(picture);
      drawCloth();
    };
    const printSoon = () => { cancelAnimationFrame(repaint); repaint = requestAnimationFrame(print); };

    // ── geometry in hero pixels, measured before every ScrollTrigger refresh ──
    const g = {};
    const measure = () => {
      const vw = document.documentElement.clientWidth, vh = window.innerHeight;
      root.style.setProperty('--vh', `${vh}px`);
      const heroH = hero.offsetHeight;
      g.stick = Math.min(0, vh - heroH); // a hero taller than the screen holds with its bottom edge on screen
      root.style.setProperty('--stick', `${g.stick}px`);
      g.run = vh * UNIT * end;
      root.style.setProperty('--run', `${g.run}px`);

      // The film's frame: on landscape screens a little taller than the space under the header, so
      // its top and bottom edges sit off screen; never so wide that the open box at the end of the
      // film's push-in runs off the sides (on portrait screens that is the limit).
      const avail = vh - NAV, openW = (scene.open.right - scene.open.left) / 100;
      const cw = Math.min((avail * 1.03) / RATIO, (vw * 0.96) / openW), ch = cw * RATIO;
      const left = (vw - cw) / 2, top = NAV + (avail - ch) / 2; // inside the scene layer
      gsap.set(box, { left, top, width: cw, height: ch });
      // backing store: up to 2x for sharp edges, but no wider than twice the biggest frame set
      const dpr = Math.min(window.devicePixelRatio || 1, 2, 2560 / cw), pw = Math.round(cw * dpr), ph = Math.round(ch * dpr);
      if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; makeFades(); shown = null; }
      g.width ??= frameWidth(cw);
      // the point of light in the tray, where the handkerchief comes out
      Object.assign(g, { vw, vh, sx: left + (scene.interior[0] / 100) * cw, sy: top + (scene.interior[1] / 100) * ch });
      root.style.setProperty('--fx', `${g.sx}px`);
      root.style.setProperty('--fy', `${g.sy}px`);
      if (cloth) {
        const d = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(4.2e6 / (vw * vh))), sw = Math.round(vw * d), sh = Math.round(vh * d);
        if (silk.width !== sw || silk.height !== sh) { silk.width = sw; silk.height = sh; if (g.printed) printSoon(); }
      }
      const b = scene.box; // the closed box in the film's first frame
      const bw = ((b.right - b.left) / 100) * cw, bcx = ((b.left + b.right) / 200) * cw, bcy = ((b.top + b.bottom) / 200) * ch;

      // the toolbox in the technician's hand, at rest (the stage column's own transform cleared first)
      gsap.set(col, { clearProps: 'transform' });
      const hr = hero.getBoundingClientRect(), sr = stage.getBoundingClientRect(), cr = col.getBoundingClientRect();
      const tx = sr.left - hr.left + tech.offsetLeft, ty = sr.top - hr.top + tech.offsetTop, tw = tech.offsetWidth, th = tech.offsetHeight;
      const h = scene.hand;
      const hw = ((h.right - h.left) / 100) * tw, hcx = tx + ((h.left + h.right) / 200) * tw, hcy = ty + ((h.top + h.bottom) / 200) * th;

      const sceneTop = heroH - vh; // the scene layer covers the hero's last screenful
      const fcx = left + bcx, fcy = sceneTop + top + bcy;
      Object.assign(g, {
        k: bw / hw, s0: hw / bw, dx: fcx - hcx, dy: fcy - hcy,
        colOrigin: `${hcx - (cr.left - hr.left)}px ${hcy - (cr.top - hr.top)}px`, boxOrigin: `${bcx}px ${bcy}px`,
        side: (el) => (el.closest('.stage-tool').offsetLeft < stage.offsetWidth * 0.45 ? -1 : 1),
      });
      paint();
    };
    measure();
    film = createFrameFilm({
      count: scene.count,
      url: (i) => `/frames/toolbox/${g.width}/${String(i + 1).padStart(3, '0')}.webp`,
      onFrame: (i) => { if (!shown || Math.abs(i - play.frame) <= 1.5) { shown = null; paint(); } },
    });
    ScrollTrigger.addEventListener('refreshInit', measure);
    ScrollTrigger.addEventListener('refresh', paint);

    // The frames (about 1.2 MB on a large screen, 0.8 MB on a phone) load once the page has settled,
    // or as soon as the visitor starts scrolling, whichever comes first.
    const load = () => {
      film.load();
      if (!cloth || g.printed) return;
      g.printed = true;
      print();
      document.fonts?.ready.then(printSoon);
    };
    let idle = 0;
    const settle = () => { idle = window.requestIdleCallback ? requestIdleCallback(load, { timeout: 2000 }) : setTimeout(load, 1200); };
    if (document.readyState === 'complete') settle(); else window.addEventListener('load', settle, { once: true });

    const ctxGsap = gsap.context(() => {
      // Every property of every element has exactly one tween, written as fromTo, so the scene plays
      // the same both ways and survives a refresh at any point of the scroll.
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        onUpdate() {
          paint(); // once per tick, after every tween has moved (the film's frame and its iris)
          moveCloth();
          // The cloth lies flat (or the scene is over): the hero goes, and the section under it is on show.
          // Its next rows of cards may slide in now (.svc-slot in globals.css), not behind the hero.
          const done = this.progress() > 0.9995;
          if (done) root.setAttribute('data-open', '');
          else if (root.hasAttribute('data-done')) printSoon(); // on the way back up: cards may have come in since
          root.toggleAttribute('data-done', done);
        },
        scrollTrigger: {
          trigger: root, start: () => `top ${g.stick}px`, end: () => `+=${g.run}`, scrub: 0.5, invalidateOnRefresh: true,
          onUpdate: (st) => {
            root.toggleAttribute('data-zooming', st.progress > 0.002);
            if (st.progress > 0) load();
          },
        },
      });
      // 1. push in on the toolbox in his hand; the film's first frame takes over from it
      tl.fromTo(copy, { autoAlpha: 1, x: 0 }, { autoAlpha: 0, x: -70, duration: 0.1, ease: 'power1.in' }, 0)
        .fromTo(tools, { autoAlpha: 1, x: 0, y: 0, rotation: 0 }, { autoAlpha: 0, x: (i, el) => g.side(el) * 150, y: -40, rotation: (i, el) => g.side(el) * 28, duration: 0.12, ease: 'power2.in' }, 0)
        .fromTo(col, { x: 0, y: 0, scale: 1, transformOrigin: () => g.colOrigin }, { x: () => g.dx, y: () => g.dy, scale: () => g.k, duration: ZOOM, ease: 'power2.inOut' }, 0)
        .fromTo('.tb-move', { x: () => -g.dx, y: () => -g.dy, scale: () => g.s0, transformOrigin: () => g.boxOrigin }, { x: 0, y: 0, scale: 1, duration: ZOOM, ease: 'power2.inOut' }, 0)
        .fromTo('.tb-backdrop', { opacity: 0 }, { opacity: 1, duration: DIM[DIM.length - 1][0] - DIM[0][0], ease: through(DIM) }, DIM[0][0])
        .fromTo(box, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.06 }, 0.07)
        // 2. the film's frame opens out from around the box to the whole picture, and the film plays
        //    frame by frame: the camera keeps pushing in, the latches flip, the lid opens
        .fromTo(play, { iris: 0 }, { iris: 1, duration: IRIS[1] - IRIS[0], ease: 'sine.inOut' }, IRIS[0])
        .fromTo(play, { frame: 0 }, { frame: LAST, duration: FILM[1] - FILM[0] }, FILM[0])
        // 3. the light gathers in a point, the handkerchief comes out of it and covers the page
        .fromTo('.tb-spark', { opacity: 0, scale: 0 }, { opacity: 1, scale: 1, duration: 0.09, ease: 'power2.out' }, 0.69)
        .fromTo('.tb-dive', { scale: 1 }, { scale: 1.14, duration: end - 0.76, ease: 'sine.in' }, 0.76);
      if (cloth) {
        tl.fromTo('.tb-fade', { opacity: 1 }, { opacity: 0.3, duration: 0.3 }, 0.9)
          .fromTo(veil, { p: 0 }, { p: 1, duration: CLOTH[1] - CLOTH[0] }, CLOTH[0]);
      }
    }, root);

    // A link such as /#how-it-works has sent the page to its section on the plain layout, and the
    // browser may still be smooth-scrolling there (html has scroll-behavior: smooth). The scene has
    // just made the page longer, so bring the section to the top and hold it there until it stays
    // put for a few frames, or until the visitor scrolls.
    let release = null;
    let target = null;
    try { target = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch { /* malformed hash */ }
    if (target && !root.contains(target)) {
      const t0 = performance.now(), inputs = ['wheel', 'touchstart', 'keydown', 'pointerdown'];
      let frame = 0, still = 0;
      release = () => { cancelAnimationFrame(frame); inputs.forEach((e) => removeEventListener(e, release)); release = null; };
      const hold = () => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const want = Math.min(max, window.scrollY + target.getBoundingClientRect().top);
        if (Math.abs(want - window.scrollY) > 1) { window.scrollTo({ top: want, behavior: 'instant' }); still = 0; } else still++;
        if (still < 12 && performance.now() - t0 < 2000) frame = requestAnimationFrame(hold); else release();
      };
      inputs.forEach((e) => addEventListener(e, release, { passive: true }));
      hold();
    }

    return () => {
      release?.();
      window.removeEventListener('load', settle);
      if (window.cancelIdleCallback) cancelIdleCallback(idle); else clearTimeout(idle);
      ScrollTrigger.removeEventListener('refreshInit', measure);
      ScrollTrigger.removeEventListener('refresh', paint);
      ctxGsap.revert();
      gsap.ticker.remove(sway);
      cancelAnimationFrame(repaint);
      slots.forEach((el) => el.classList.remove('on-cloth'));
      cloth?.dispose();
      film.dispose();
      root.classList.remove('is-live');
      root.removeAttribute('data-zooming');
      root.removeAttribute('data-open');
      root.removeAttribute('data-done');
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
                <div className="tb-dive" style={{ transformOrigin: origin(scene.interior) }}>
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
