'use client';
import { useEffect, useRef, useState } from 'react';

// A category's photo. catalog.json holds the path without size; the files are <path>-400.webp, -640.webp and
// -1200.webp (4:3, sources in design/photo-sources.md). imageFocus is the part to keep where the frame is
// narrower than the photo. Decorative: the category name is always next to it.
// Until it has loaded, a skeleton shows in its place. The parent is the frame: positioned, with a fixed shape.
export default function ServicePhoto({ category: c, sizes }) {
  const img = useRef(null);
  const [ready, setReady] = useState(false);
  useEffect(() => { if (img.current.complete) setReady(true); }, []); // loaded before React got here
  const done = () => setReady(true);
  return (<>
    {!ready && <span className="sk photo-wait" aria-hidden="true" />}
    <img
      ref={img} loading="lazy" onLoad={done} onError={done} src={`${c.image}-640.webp`} srcSet={[400, 640, 1200].map((w) => `${c.image}-${w}.webp ${w}w`).join(', ')} sizes={sizes}
      width={640} height={480} alt="" decoding="async" fetchPriority="low" style={{ objectPosition: c.imageFocus }}
    />
  </>);
}
