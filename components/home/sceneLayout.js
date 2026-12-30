// How the hero's scroll scene shapes the page: how long it is, and where the hero holds still. Apart from the
// animation (sceneEngine.js), because the page needs its final length at once, while the animation loads later.

// Times in the scene are in units of unit() screen heights of scrolling. It lasts until the cloth is flat.
export const CLOTH = [0.765, 1.34]; // the handkerchief comes out of the light and covers the page
const PLAIN_END = 0.86; // where the scene ends without it (no WebGL 2)
const unit = () => (window.innerWidth < 768 ? 2 : 2.6); // phones: a flick covers more of a small screen, so less of it

export const sceneEnd = (hasCloth) => (hasCloth ? CLOTH[1] : PLAIN_END);

/** Sets the scene's length and the hero's resting place (read by .hero-scene in globals.css), and returns them. */
export function layoutScene(root, end) {
  const vw = document.documentElement.clientWidth, vh = window.innerHeight;
  const heroH = root.querySelector('.hero').offsetHeight;
  const stick = Math.min(0, vh - heroH); // a hero taller than the screen holds with its bottom edge on screen
  const run = vh * unit() * end;
  root.style.setProperty('--vh', `${vh}px`);
  root.style.setProperty('--stick', `${stick}px`);
  root.style.setProperty('--run', `${run}px`);
  return { vw, vh, heroH, stick, run };
}
