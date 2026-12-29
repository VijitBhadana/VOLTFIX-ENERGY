// A category's photo. catalog.json holds the path without size; the files are <path>-640.webp and
// <path>-1200.webp (4:3, sources in design/photo-sources.md). imageFocus is the part to keep where
// the frame is narrower than the photo. Decorative: the category name is always next to it.
export default function ServicePhoto({ category: c, sizes, loading = 'lazy' }) {
  return (
    <img
      src={`${c.image}-640.webp`} srcSet={`${c.image}-640.webp 640w, ${c.image}-1200.webp 1200w`} sizes={sizes}
      width={640} height={480} alt="" loading={loading} decoding="async" fetchPriority="low" style={{ objectPosition: c.imageFocus }}
    />
  );
}
