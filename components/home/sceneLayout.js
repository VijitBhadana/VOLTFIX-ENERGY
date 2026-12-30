// How the hero's scroll scene shapes the page: how long it is, and where the hero holds still. Apart from the
// animation (sceneEngine.js), because the page needs its final length at once, while the animation loads later.

// Times in the scene are in units of unit() screen heights of scrolling. It lasts until the cloth is flat.
export const CLOTH = [0.765, 1.34]; // the handkerchief comes out of the light and covers the page
const PLAIN_END = 0.86; // where the scene ends without it (no WebGL 2)
const unit = () => (window.innerWidth < 768 ? 2 : 2.6); // phones: a flick covers more of a small screen, so less of it

export const sceneEnd = (hasCloth) => (hasCloth ? CLOTH[1] : PLAIN_END);

export const isTouch = () => window.matchMedia('(hover: none), (pointer: coarse)').matches;

// How much of the page the scene covers. On a phone innerHeight is not enough: the address bar folds away while
// scrolling, and in Safari the page also shows behind it, so the next section would peek out under the scene.
// The screen's own height is always enough. Never more than the hero itself, which has to fill it.
function coverHeight(heroH) {
  const seen = window.innerHeight;
  if (!isTouch()) return seen;
  const { width, height } = window.screen; // iPhones do not swap these when turned
  const full = window.innerWidth > seen ? Math.min(width, height) : Math.max(width, height);
  return Math.max(seen, Math.min(full, heroH, Math.round(seen * 1.35)));
}

/** Sets the scene's length and the hero's resting place (read by .hero-scene in globals.css), and returns them. */
export function layoutScene(root, end) {
  const vw = document.documentElement.clientWidth, heroH = root.querySelector('.hero').offsetHeight;
  const vh = coverHeight(heroH);
  const stick = Math.min(0, vh - heroH); // a hero taller than the screen holds with its bottom edge on screen
  const run = window.innerHeight * unit() * end;
  root.style.setProperty('--vh', `${vh}px`);
  root.nextElementSibling?.style.setProperty('--vh', `${vh}px`); // pulled up under the hero by exactly this much
  root.style.setProperty('--stick', `${stick}px`);
  root.style.setProperty('--run', `${run}px`);
  return { vw, vh, heroH, stick, run };
}
