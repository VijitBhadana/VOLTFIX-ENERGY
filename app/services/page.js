import ServiceExplorer from './ServiceExplorer';
import { categories, services } from '@/lib/catalog';

export const metadata = {
  title: 'All home services',
  description: `Explore ${services.length} doorstep services in ${categories.length} categories: cleaning, plumbing, electrical, AC, appliances, painting, carpentry, pest control, salon, solar and more.`,
  alternates: { canonical: '/services' },
};

// Static: built once, so a link to it can load it ahead and it opens at once. The city from the hero's location
// search (?city=…) is read in the browser, by ServiceExplorer.
export default function Services() {
  return <main id="main" tabIndex={-1}><ServiceExplorer /></main>;
}
