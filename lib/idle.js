/** Runs `fn` once the page has loaded and the browser has nothing better to do. Returns a function that calls it off. */
export function whenIdle(fn, timeout = 2000) {
  const idle = window.requestIdleCallback; // not in every Safari
  let id = 0;
  const wait = () => { id = idle ? idle(() => fn(), { timeout }) : setTimeout(fn, 200); };
  if (document.readyState === 'complete') wait(); else window.addEventListener('load', wait, { once: true });
  return () => { window.removeEventListener('load', wait); if (idle) cancelIdleCallback(id); else clearTimeout(id); };
}
