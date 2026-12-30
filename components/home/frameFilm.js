// A scroll-scrubbed frame sequence: the 3d-trime skill's useFrameSequence, as plain JavaScript for
// the hero scene (components/home/HeroScene.js). The compressed frames are fetched once and kept;
// only a window of decoded frames around the playhead exists at a time, so a phone holds about two
// dozen bitmaps rather than the whole film.

// createImageBitmap is the fast path, but it throws in hidden tabs and some webviews ("the source
// image could not be decoded"), which would leave the canvas blank: fall back to an <img>, which
// decodes everywhere. ctx.drawImage takes either.
async function decodeBlob(blob) {
  try {
    return { img: await createImageBitmap(blob), url: null };
  } catch {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.decoding = 'async';
    await new Promise((resolve, reject) => { img.onload = resolve; img.onerror = reject; img.src = url; });
    return { img, url };
  }
}

const release = (frame) => (frame.url ? URL.revokeObjectURL(frame.url) : frame.img.close?.());

const WINDOW = 12; // decoded frames kept on each side of the playhead
const PARALLEL = 4; // frames fetched at a time

// The first frame, then every fourth, then the ones between them: after a quarter of the download the whole film
// can be scrubbed, and it gets finer from there. `half` leaves out every other frame.
const inOrder = (count, half) => {
  const list = [];
  for (const [from, step] of [[0, 4], [2, 4], ...(half ? [] : [[1, 2]])]) for (let i = from; i < count; i += step) list.push(i);
  return list;
};

export function createFrameFilm({ count, url, onFrame, half = false }) {
  const blobs = new Array(count).fill(null);
  const frames = new Map(); // index -> decoded frame
  const busy = new Set();
  let alive = true, started = false, centre = 0;

  const near = (i) => Math.abs(i - centre) <= WINDOW;

  function decode(i) {
    if (i < 0 || i >= count || frames.has(i) || busy.has(i) || !blobs[i]) return;
    busy.add(i);
    decodeBlob(blobs[i])
      .then((frame) => {
        if (!alive || !near(i)) return release(frame);
        frames.set(i, frame);
        onFrame(i);
      })
      .catch(() => { /* the nearest decoded frame is drawn instead */ })
      .finally(() => busy.delete(i));
  }

  async function fetchFrame(i) {
    const res = await fetch(url(i), { priority: 'low' });
    if (!res.ok) throw new Error(`frame ${i + 1}: ${res.status}`);
    blobs[i] = await res.blob();
    if (alive && near(i)) decode(i);
  }

  return {
    /** Fetch the first frame, then the rest. Safe to call more than once. */
    load() {
      if (started) return;
      started = true;
      const order = inOrder(count, half);
      let next = 1;
      const worker = async () => {
        while (alive && next < order.length) {
          const i = order[next++];
          try { await fetchFrame(i); } catch { /* a missing frame is drawn from its neighbour */ }
        }
      };
      fetchFrame(0).catch(() => {}).finally(() => { for (let k = 0; k < PARALLEL; k++) worker(); });
    },
    /** Decode around frame i and let go of frames far from it. */
    focus(i) {
      centre = i;
      for (let d = 0; d <= WINDOW; d++) { decode(i + d); decode(i - d); }
      for (const [j, frame] of frames) if (!near(j)) { release(frame); frames.delete(j); }
    },
    /** The decoded frame i, or null. */
    get: (i) => frames.get(i) || null,
    /** Frame i, or the closest decoded frame while it is still on its way. */
    nearest(i) {
      if (frames.has(i)) return frames.get(i);
      for (let d = 1; d < count; d++) {
        if (frames.has(i - d)) return frames.get(i - d);
        if (frames.has(i + d)) return frames.get(i + d);
      }
      return null;
    },
    dispose() {
      alive = false;
      frames.forEach(release);
      frames.clear();
    },
  };
}
