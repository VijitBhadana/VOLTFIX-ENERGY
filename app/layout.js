import './globals.css';
import Link from 'next/link';
import Navbar from '@/components/site/Navbar';
import Analytics from '@/components/site/Analytics';
import Reveal from '@/components/site/Reveal';
import LoginGate from '@/components/auth/LoginGate';
import Logo from '@/components/site/Logo';
import { categories, SOLAR_SLUG } from '@/lib/catalog';
import { SITE_URL, SITE_NAME, SITE_DESC, CONTACT_EMAIL, CONTACT_PHONE, SESSION_HINT } from '@/lib/site';

// Inter (variable, latin), as in the design, is declared in globals.css and self-hosted. It is preloaded here by
// hand: next/font does not add its preload when the site is built on Windows, so the text would be laid out twice.
const FONT = '/fonts/inter-latin-var.woff2';

// Runs before the first paint. Has this browser been signed in (lib/auth.js)? Then the header keeps the badge's place
// instead of showing Log In / Sign Up until the session has been checked. Does the address name a section? Then every
// block is laid out from the start (.later in globals.css), so that the browser finds the right place for it.
const EARLY = `(function(d){if(location.hash)d.setAttribute('data-settled','');try{if(localStorage.getItem('${SESSION_HINT}'))d.setAttribute('data-member','')}catch(e){}})(document.documentElement)`;

const TITLE = 'VoltFix Energy | Home services at your doorstep';
export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: TITLE, template: '%s | VoltFix Energy' },
  description: SITE_DESC,
  applicationName: SITE_NAME,
  alternates: { canonical: '/' },
  openGraph: { type: 'website', siteName: SITE_NAME, title: TITLE, description: SITE_DESC, url: '/', locale: 'en_IN' },
  twitter: { card: 'summary_large_image', title: SITE_NAME, description: SITE_DESC },
  robots: { index: true, follow: true },
  formatDetection: { telephone: false },
};
export const viewport = { width: 'device-width', initialScale: 1, themeColor: '#060a09', colorScheme: 'dark' };

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'Organization', '@id': `${SITE_URL}/#org`, name: SITE_NAME, url: SITE_URL, logo: `${SITE_URL}/icon.png`, email: CONTACT_EMAIL, ...(CONTACT_PHONE ? { telephone: CONTACT_PHONE } : {}), areaServed: 'IN' },
    { '@type': 'WebSite', '@id': `${SITE_URL}/#site`, url: SITE_URL, name: SITE_NAME, inLanguage: 'en-IN', publisher: { '@id': `${SITE_URL}/#org` } },
  ],
};

const footerCols = [
  ['Services', [...categories.filter((c) => c.featured && c.slug !== SOLAR_SLUG).map((c) => [c.name, `/services#${c.slug}`]), ['All services', '/services']]],
  ['Solar', [['Compare installers', '/compare'], ['Subsidy calculator', '/calculator'], ['Book a solar service', `/book?category=${SOLAR_SLUG}`]]],
  ['Company', [['How it works', '/#how-it-works'], ['About us', '/#about'], ['Join as a professional', '/book?role=electrician'], ['My account', '/account'], ['My bookings', '/dashboard'], ['Privacy policy', '/privacy']]],
];

export default function RootLayout({ children }) {
  return (<html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning><head>
    <link rel="preload" href={FONT} as="font" type="font/woff2" crossOrigin="anonymous" />
  </head><body>
    <script dangerouslySetInnerHTML={{ __html: EARLY }} />
    <a href="#main" className="skip-link">Skip to content</a>
    <Navbar />{children}
    <footer id="contact" className="site-footer later mt-8 border-t border-[#1b2420] pb-5 pt-9 [--h:853px] md:[--h:511px] xl:[--h:297px]">
      <span className="footer-mark" aria-hidden="true">VOLTFIX</span>
      <div className="wrap grid grid-cols-2 gap-x-6 gap-y-5 md:grid-cols-4 md:gap-y-7 xl:grid-cols-[1.35fr_1.45fr_.85fr_1.45fr] xl:gap-x-10">
        <div className="col-span-2 md:col-span-4 xl:col-span-1">
          <Link href="/" aria-label="VoltFix Energy home" className="-my-2 inline-block py-2"><Logo /></Link>
          <p className="mt-3 max-w-[320px] text-[14.5px] leading-relaxed text-tx2">Vetted professionals for every home service, booked in a minute and delivered at your doorstep.</p>
          <div className="mt-1 flex flex-col items-start text-[14.5px] md:mt-3 md:gap-1">
            <a href={`mailto:${CONTACT_EMAIL}`} className="foot-link text-[#d4dbd7]">{CONTACT_EMAIL}</a>
            {CONTACT_PHONE && <a href={`tel:${CONTACT_PHONE.replace(/\s/g, '')}`} className="foot-link text-[#d4dbd7]">{CONTACT_PHONE}</a>}
          </div>
        </div>
        {footerCols.map(([title, links]) => (
          <nav key={title} aria-label={`Footer: ${title}`} className={links.length > 6 ? 'col-span-2 xl:col-span-1' : undefined}>
            <h2 className="text-[15px] font-semibold text-white">{title}</h2>
            <ul className={`foot-links text-[14.5px] text-tx2 ${links.length > 6 ? 'grid-cols-2' : links.length > 4 ? 'xl:grid-cols-[1.35fr_1fr]' : ''}`}>
              {links.map(([l, h]) => <li key={l}><Link href={h} className="foot-link">{l}</Link></li>)}
            </ul>
          </nav>
        ))}
      </div>
      <div className="wrap mt-7">
        <div className="flex flex-wrap justify-between gap-3 border-t border-white/10 pt-4 text-[13.5px] text-tx2">
          <p>© {new Date().getFullYear()} {SITE_NAME}. All rights reserved.</p>
          <p>Serving homes across India.</p>
        </div>
      </div>
    </footer>
    <LoginGate />
    <Reveal />
    <Analytics />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
  </body></html>);
}
