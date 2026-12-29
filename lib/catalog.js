// What a customer can book: categories, each with its services (data in catalog.json).
// The backend validates bookings against its own copy of the service names
// (backend/src/common/catalog.ts): change both together. backend/test/unit/catalog-sync.spec.ts
// fails if they drift apart, because a name the API does not know makes every such booking fail.
import catalog from './catalog.json';

export const categories = catalog.categories;
export const featuredCategories = categories.filter((c) => c.featured);
export const services = categories.flatMap((c) => c.services);

const bySlug = new Map(categories.map((c) => [c.slug, c]));
const byService = new Map(categories.flatMap((c) => c.services.map((s) => [s, c])));

export const getCategory = (slug) => bySlug.get(slug) || null;
export const categoryOf = (service) => byService.get(service) || null;

// Links that go with the solar category: the installer comparison and the subsidy calculator.
export const SOLAR_SLUG = 'solar';
export const solarTools = [
  { href: '/compare', label: 'Compare installers' },
  { href: '/calculator', label: 'Subsidy calculator' },
];
