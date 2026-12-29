import Link from 'next/link';
import { ArrowRight, BadgeCheck, CalendarCheck, Calculator, Scale, Search, Star, UserRoundCheck } from 'lucide-react';
import HeroScene from '@/components/home/HeroScene';
import HeroStage from '@/components/home/HeroStage';
import LocationSearch from '@/components/home/LocationSearch';
import WhyChooseUs from '@/components/home/WhyChooseUs';
import CategoryCard from '@/components/services/CategoryCard';
import CategoryIcon from '@/components/services/CategoryIcon';
import { categories, featuredCategories, services, getCategory, SOLAR_SLUG } from '@/lib/catalog';
import { companies, cities } from '@/lib/data';
import { HOMES_POWERED, RATING, HAPPY_CUSTOMERS } from '@/lib/site';

export const metadata = { alternates: { canonical: '/' } };

const steps = [
  [Search, 'Choose a service', `Pick from ${services.length} services in ${categories.length} categories, or search for the one you need.`],
  [CalendarCheck, 'Pick a date', 'Tell us your city, a preferred date and anything the professional should know.'],
  [UserRoundCheck, 'We confirm and come over', 'A professional confirms by phone and arrives at your door, ready to work.'],
];

// Figures shown in About. All are counted from the catalogue except "homes powered", which only
// appears when NEXT_PUBLIC_HOMES_POWERED is set to a number you can back up.
const facts = [
  [String(categories.length), 'Service categories'],
  [`${services.length}`, 'Services you can book'],
  [String(cities.length), 'Cities served'],
  HOMES_POWERED ? [HOMES_POWERED, 'Homes powered by solar'] : ['₹78,000', 'Max solar subsidy (PM Surya Ghar)'],
];

function TrustLine() {
  // The design shows a rating and a customer count. They appear only once they are real
  // (NEXT_PUBLIC_RATING, NEXT_PUBLIC_HAPPY_CUSTOMERS); until then the line states what the catalogue holds.
  return (
    <p className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px] text-tx2">
      {RATING
        ? <><span className="inline-flex items-center gap-1.5"><Star size={16} className="fill-[#f5b301] text-[#f5b301]" aria-hidden="true" />{RATING}/5 Rating</span>{HAPPY_CUSTOMERS && <><span aria-hidden="true" className="text-tx3">|</span><span>{HAPPY_CUSTOMERS} Happy Homeowners</span></>}</>
        : <><span className="inline-flex items-center gap-1.5"><BadgeCheck size={16} className="text-volt" aria-hidden="true" />{services.length}+ home services</span><span aria-hidden="true" className="text-tx3">|</span><span>{cities.length} cities across India</span></>}
    </p>
  );
}

export default function Home() {
  const solar = getCategory(SOLAR_SLUG);
  return (<main id="main" tabIndex={-1}>
    <HeroScene>
      <div className="wrap grid items-end gap-4 lg:grid-cols-[minmax(0,1.04fr)_minmax(0,1fr)]">
        <div data-hero-copy className="self-center pb-4 pt-10 lg:pb-20 lg:pt-12">
          <h1 className="rise text-[clamp(34px,4.2vw,47px)] leading-[1.24]">We Bring <span className="accent">Quality Services</span><br className="hidden sm:block" /> Right to Your <span className="accent">Doorstep</span>.</h1>
          <p className="rise mt-5 max-w-[580px] text-[16px] leading-relaxed text-tx2 sm:text-[17px]">Professional, vetted, and reliable experts right at your door. Booking home services is now effortless, fast, and transparent.</p>
          <div className="rise mt-8"><LocationSearch /></div>
          <div className="rise mt-4 flex flex-wrap gap-3">
            <Link href="/book" data-track="cta_click" data-track-label="hero_book" data-track-where="hero" className="btn">Book Now</Link>
            <Link href="/services" data-track="cta_click" data-track-label="hero_explore" data-track-where="hero" className="btn btn-ghost">Explore Services</Link>
          </div>
          <TrustLine />
        </div>
        <div data-hero-stage className="mx-auto w-full max-w-[520px] self-end lg:max-w-none"><HeroStage /></div>
      </div>
    </HeroScene>

    <section id="services">
      <div className="wrap !max-w-[1108px]">
        <span className="eyebrow">Our Services</span>
        <h2 className="title">Everything You Need, All in One Place.</h2>
        <div className="svc-grid mt-8">
          {featuredCategories.map((c) => <div key={c.slug} className="svc-slot" data-reveal="late"><CategoryCard category={c} /></div>)}
        </div>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-3" data-reveal>
          <Link href="/services" data-track="cta_click" data-track-label="see_all_services" data-track-where="home_services" className="btn btn-ghost">Explore all {categories.length} categories <ArrowRight size={16} aria-hidden="true" /></Link>
          <span className="text-[14px] text-tx2">{categories.filter((c) => !c.featured).map((c) => c.name).join(' · ')}</span>
        </div>
      </div>
    </section>

    <section id="how-it-works" className="!pt-4">
      <div className="wrap">
        <h2 className="title underline-accent">How It Works</h2>
        <ol className="mt-10 grid gap-5 md:grid-cols-3">
          {steps.map(([Icon, title, text], i) => (
            <li key={title} className="feature" data-reveal>
              <div className="flex items-center justify-between"><Icon size={36} strokeWidth={1.6} className="text-volt" aria-hidden="true" /><span className="text-[40px] font-bold leading-none text-white/10">0{i + 1}</span></div>
              <h3 className="mt-5 text-[20px] font-semibold">{title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-tx2">{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>

    <WhyChooseUs />

    <section id="solar" className="!pt-4">
      <div className="wrap">
        <div className="feature grid items-center gap-8 !p-8 md:grid-cols-[auto_1fr_auto]" data-reveal>
          <span className="flex h-16 w-16 items-center justify-center rounded-xl bg-[var(--chip)] text-volt"><CategoryIcon name={solar.icon} size={34} /></span>
          <div>
            <span className="eyebrow !mb-2">Solar &amp; Energy</span>
            <h2 className="text-[clamp(22px,2.6vw,28px)]">Thinking about rooftop solar?</h2>
            <p className="mt-2 max-w-[620px] text-tx2">Compare {companies.length} installers on price, warranty and subsidy, see what PM Surya Ghar takes off your cost, then book an install, cleaning or yearly maintenance.</p>
          </div>
          <div className="flex flex-wrap gap-3 md:flex-col">
            <Link href="/compare" data-track="cta_click" data-track-label="solar_compare" data-track-where="home_solar" className="btn"><Scale size={17} aria-hidden="true" />Compare installers</Link>
            <Link href="/calculator" data-track="cta_click" data-track-label="solar_calculator" data-track-where="home_solar" className="btn btn-ghost"><Calculator size={17} aria-hidden="true" />Subsidy calculator</Link>
          </div>
        </div>
      </div>
    </section>

    <section id="about" className="!pt-4">
      <div className="wrap grid gap-10 lg:grid-cols-2 lg:items-center">
        <div data-reveal>
          <h2 className="title underline-accent">About Us</h2>
          <p className="lead mt-6">VoltFix Energy started as a solar and electrical company. Now one booking brings a vetted professional to your door for almost anything your home needs, from a dripping tap to a full rooftop solar install.</p>
          <div className="mt-6 rounded-xl border border-line bg-[var(--surface)] p-5">
            <h3 className="text-[17px] font-semibold">Are you a professional?</h3>
            <p className="mt-1 text-[15px] text-tx2">Electricians, plumbers, cleaners, technicians and beauty experts: join VoltFix and get jobs near you.</p>
            <Link href="/book?role=electrician" data-track="cta_click" data-track-label="about_join" data-track-where="home_about" className="link-arrow mt-3">Join as a professional <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
        </div>
        <dl className="grid grid-cols-2 gap-5">
          {facts.map(([n, l]) => (
            <div key={l} className="feature" data-reveal>
              <dt className="text-[14px] text-tx2">{l}</dt>
              <dd className="mt-1 text-[clamp(28px,3vw,36px)] font-bold tracking-tight text-volt">{n}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>

    <section className="!pt-4">
      <div className="wrap">
        <div className="cta-band px-6 py-14 text-center sm:py-16" data-reveal>
          <h2 className="text-[clamp(26px,3.4vw,38px)]">Your Service. Your Schedule. Your Doorstep.</h2>
          <p className="mx-auto mt-3 max-w-[560px] text-[17px] text-[#c9d2cd]">Book your expert doorstep service today and experience hassle-free home care.</p>
          <Link href="/book" data-track="cta_click" data-track-label="cta_band" data-track-where="home_bottom" className="btn mt-8 !px-8 !py-4 text-[16px]">Book Your Service</Link>
        </div>
      </div>
    </section>
  </main>);
}
