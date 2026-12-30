// Single source of truth for site-level settings (safe for server and client).
const rawBase = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
export const SITE_URL = rawBase.replace(/\/+$/, '');
export const SITE_NAME = 'VoltFix Energy Solutions';
export const SITE_DESC = 'Book vetted professionals at your doorstep: cleaning, plumbing, electrical, AC, appliance repair, painting, salon, pest control, solar and more, across India.';
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || 'hello@voltfix.in';
export const CONTACT_PHONE = process.env.NEXT_PUBLIC_CONTACT_PHONE || '';
export const ANALYTICS = {
  ga: process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || '',
  plausible: process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN || '',
  firstParty: process.env.NEXT_PUBLIC_FIRST_PARTY_ANALYTICS !== 'false',
};
// Optional social proof, shown on the home page ONLY when set to figures you can substantiate
// (the design shows "4.9/5 Rating | 25,000+ Happy Homeowners": set e.g. 4.9 and 25,000+ once true).
export const HOMES_POWERED = process.env.NEXT_PUBLIC_HOMES_POWERED || '';
export const RATING = process.env.NEXT_PUBLIC_RATING || '';
export const HAPPY_CUSTOMERS = process.env.NEXT_PUBLIC_HAPPY_CUSTOMERS || '';
// localStorage key set while someone is signed in on this browser. Only a hint for what to draw first (lib/auth.js).
export const SESSION_HINT = 'vf_member';
export const PUBLIC_ROUTES = ['/', '/services', '/compare', '/calculator', '/book', '/privacy'];
