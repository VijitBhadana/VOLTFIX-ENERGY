// Paints the first screenful of a section onto a canvas, from its live layout: boxes, borders, text
// line by line, photos and icons. The hero's cloth (cloth.js) wears this picture while it unfolds, and
// lands exactly on the real section, so both have to match. It covers what Our Services uses; it is
// not a general HTML renderer (no shadows, no gradients except the notch of the service card).

const px = (v) => parseFloat(v) || 0;
const clear = (c) => !c || c === 'transparent' || /^rgba\(.*,\s*0\)$/.test(c);

// Icons are inline SVG: each becomes an image once, in the colour it has on the page.
const icons = new Map();
function icon(svg, w, h, color) {
  const copy = svg.cloneNode(true);
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  copy.setAttribute('width', w * 3); copy.setAttribute('height', h * 3); // sharp on dense screens
  copy.style.color = color;
  const src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
  if (!icons.has(src)) { const img = new Image(); img.src = src; icons.set(src, img); }
  return icons.get(src);
}

/**
 * Draws `section` (its top-left at 0,0) on `canvas`, which stands for width x height CSS pixels.
 * `skip(el)`: leave this element out. Returns the images that were not ready yet.
 */
export function paintSection(section, canvas, width, height, skip = () => false) {
  const ctx = canvas.getContext('2d');
  const k = canvas.width / width, origin = section.getBoundingClientRect(), waiting = [];
  const place = (r) => ({ x: r.left - origin.left, y: r.top - origin.top, w: r.width, h: r.height });
  const path = (b, radii) => { ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, radii); };

  const image = (img, b, s) => {
    if (!img.complete || !img.naturalWidth) { waiting.push(img); return; }
    const iw = img.naturalWidth, ih = img.naturalHeight;
    const z = Math.max(b.w / iw, b.h / ih), w = iw * z, h = ih * z; // object-fit: cover
    const [fx, fy] = s.objectPosition.split(' ').map((v) => px(v) / 100);
    // Clipped, not cropped with a source rectangle: with srcset, that is in other pixels than naturalWidth.
    ctx.beginPath(); ctx.rect(b.x, b.y, b.w, b.h); ctx.clip();
    ctx.drawImage(img, b.x + (b.w - w) * fx, b.y + (b.h - h) * fy, w, h);
  };

  const text = (node, s) => {
    const str = node.data;
    if (!str.trim()) return;
    ctx.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
    ctx.fillStyle = s.color;
    ctx.textBaseline = 'alphabetic';
    if ('letterSpacing' in ctx) ctx.letterSpacing = s.letterSpacing === 'normal' ? '0px' : s.letterSpacing;
    // group the words into the lines the browser broke them into
    const range = document.createRange(), lines = [];
    for (const m of str.matchAll(/\S+/g)) {
      range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length);
      const r = place(range.getBoundingClientRect()), last = lines[lines.length - 1];
      if (last && Math.abs(last.y - r.y) < 3) last.t += ` ${m[0]}`; else lines.push({ ...r, t: m[0] });
    }
    for (const l of lines) {
      const t = s.textTransform === 'uppercase' ? l.t.toUpperCase() : l.t, m = ctx.measureText(t);
      const up = m.fontBoundingBoxAscent, down = m.fontBoundingBoxDescent;
      ctx.fillText(t, l.x, l.y + (l.h - up - down) / 2 + up);
    }
  };

  // the notch of the service card (.svc-notch): its two pseudo-elements round the photo beside it
  const notch = (el, b, s) => {
    const r = px(getComputedStyle(el, '::before').width);
    ctx.fillStyle = s.backgroundColor;
    for (const [x, y] of [[b.x + b.w - r, b.y - r], [b.x - r, b.y + b.h - r]]) {
      ctx.beginPath(); ctx.rect(x, y, r + 0.5, r + 0.5); ctx.arc(x, y, r, 0, Math.PI / 2); ctx.lineTo(x, y); ctx.fill('evenodd');
    }
  };

  const walk = (el, alpha) => {
    if (skip(el)) return;
    const s = getComputedStyle(el);
    if (s.display === 'none' || s.visibility === 'hidden') return;
    const a = el === section ? 1 : alpha * Number(s.opacity); // the section itself is hidden while the cloth is out
    if (a < 0.02) return;
    const b = place(el.getBoundingClientRect());
    if (b.y > height || (b.h && b.y + b.h < 0)) return;
    ctx.save();
    ctx.globalAlpha = a;
    const radius = [s.borderTopLeftRadius, s.borderTopRightRadius, s.borderBottomRightRadius, s.borderBottomLeftRadius]
      .map((v) => Math.min(v.includes('%') ? (px(v) / 100) * b.w : px(v), b.w / 2, b.h));
    if (el !== section && !clear(s.backgroundColor)) { path(b, radius); ctx.fillStyle = s.backgroundColor; ctx.fill(); }
    const line = px(s.borderTopWidth);
    if (line && !clear(s.borderTopColor)) {
      path({ x: b.x + line / 2, y: b.y + line / 2, w: b.w - line, h: b.h - line }, radius.map((v) => Math.max(0, v - line / 2)));
      ctx.lineWidth = line; ctx.strokeStyle = s.borderTopColor; ctx.stroke();
    }
    if (el.tagName === 'IMG') image(el, b, s);
    else if (el.tagName === 'svg') {
      const img = icon(el, b.w, b.h, s.color);
      if (img.complete && img.naturalWidth) ctx.drawImage(img, b.x, b.y, b.w, b.h); else waiting.push(img);
    } else {
      if (el.classList.contains('svc-notch')) notch(el, b, s);
      if (s.overflow === 'hidden') { path(b, radius); ctx.clip(); }
      for (const child of el.childNodes) {
        if (child.nodeType === 3) text(child, s); else if (child.nodeType === 1) walk(child, a);
      }
    }
    ctx.restore();
  };

  ctx.setTransform(k, 0, 0, k, 0, 0);
  ctx.globalAlpha = 1;
  ctx.fillStyle = getComputedStyle(document.body).backgroundColor;
  ctx.fillRect(0, 0, width, height);
  walk(section, 1);
  return waiting;
}
