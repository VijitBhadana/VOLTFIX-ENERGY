import ServiceExplorer from './ServiceExplorer';
import { categories, services } from '@/lib/catalog';
import { cities } from '@/lib/data';

export const metadata = {
  title: 'All home services',
  description: `Explore ${services.length} doorstep services in ${categories.length} categories: cleaning, plumbing, electrical, AC, appliances, painting, carpentry, pest control, salon, solar and more.`,
  alternates: { canonical: '/services' },
};

// The city comes from the hero's location search (?city=…). Only a served city is passed on.
export default async function Services({ searchParams }) {
  const q = await searchParams;
  const raw = Array.isArray(q.city) ? q.city[0] : q.city;
  const city = cities.includes(raw) ? raw : '';
  return (<main id="main" tabIndex={-1}>
    <ServiceExplorer city={city}>
      <span className="eyebrow !mb-2.5">Our Services</span>
      <h1 className="text-[clamp(28px,3.4vw,40px)]">{city ? <>Home services in <span className="accent">{city}</span></> : <>All services, <span className="accent">one place</span>.</>}</h1>
      <p className="lead mt-2 !max-w-none text-[15.5px]">{services.length} doorstep services in {categories.length} categories. Pick one, choose a date, and a vetted professional comes to you.{city && ` Your city is filled in when you book.`}</p>
    </ServiceExplorer>
  </main>);
}
