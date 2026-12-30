import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import CategoryIcon from './CategoryIcon';
import ServicePhoto from './ServicePhoto';

// The service card: a wide photo with a "N services" badge and a notch cut into its bottom-right
// corner for the round arrow, then name, one line and two tags (phones show the name only: two small
// cards a row). The arrow books the category; anywhere else on the card opens it on /services (the
// title link is stretched over the card).
// Categories without a photo yet get an illustrated tile in the same frame.
export default function CategoryCard({ category: c, where = 'home', city = '' }) {
  const q = new URLSearchParams({ category: c.slug, ...(city ? { city } : {}) });
  return (
    <article className="svc-card">
      <div className="svc-top">
        <div className="svc-photo">
          {c.image
            ? <ServicePhoto category={c} sizes="(min-width:1024px) 305px, (min-width:768px) 28vw, 43vw" />
            : <span className="svc-art"><CategoryIcon name={c.icon} size={72} strokeWidth={1.1} /></span>}
        </div>
        <span className="svc-notch" aria-hidden="true" />
        <span className="svc-badge"><CategoryIcon name={c.icon} size={16} strokeWidth={2} className="text-mint" />{c.services.length} services</span>
        <Link href={`/book?${q}`} data-track="cta_click" data-track-label={`category_${c.slug}`} data-track-where={where} className="svc-go" title={`Book ${c.name}`} aria-label={`Book a ${c.name} service`}>
          <ArrowUpRight size={23} strokeWidth={2.2} aria-hidden="true" />
        </Link>
      </div>
      <div className="flex flex-1 flex-col px-1 pb-1 pt-2.5 sm:px-2 sm:pb-1.5 sm:pt-4">
        <h3 className="text-[16px] font-bold leading-snug sm:text-[20px] sm:leading-[1.15]"><Link href={`/services#${c.slug}`} className="svc-link">{c.name}</Link></h3>
        <p className="mb-4 mt-2 hidden text-[14.5px] leading-relaxed text-tx2 sm:block">{c.blurb}</p>
        {c.tags?.length > 0 && <ul className="mt-auto hidden flex-wrap gap-2 sm:flex">{c.tags.map((t) => <li key={t} className="svc-tag">{t}</li>)}</ul>}
      </div>
    </article>
  );
}
