import { redirect } from 'next/navigation';
import BookForm from './BookForm';
import { companies, cities } from '@/lib/data';
import { services, getCategory, categoryOf, SOLAR_SLUG } from '@/lib/catalog';

export const metadata = {
  title: 'Book a home service',
  description: 'Book a vetted professional at your doorstep: cleaning, plumbing, electrical, AC, appliances, painting, salon, solar and more.',
  alternates: { canonical: '/book' },
};

// Reading the query string on the SERVER means the form is in the first HTML response (no client
// bail-out behind <Suspense>, no layout jump) and only whitelisted values reach the client.
export default async function Book({ searchParams }) {
  const q = await searchParams;
  const one = (v) => (Array.isArray(v) ? v[0] : v) || '';
  if (one(q.role) === 'electrician') redirect('/work'); // old links to the professionals' form
  const service = services.includes(one(q.service)) ? one(q.service) : '';
  const company = companies.some((c) => c.slug === one(q.company)) ? one(q.company) : '';
  // the category follows the service; an installer link (from Compare) implies solar
  const category = service ? categoryOf(service).slug : getCategory(one(q.category))?.slug || (company ? SOLAR_SLUG : '');
  const initial = {
    category, service, company,
    city: cities.includes(one(q.city)) ? one(q.city) : '',
  };
  return <BookForm initial={initial} />;
}
