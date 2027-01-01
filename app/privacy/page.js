import { CONTACT_EMAIL, ANALYTICS } from '@/lib/site';

export const metadata = {
  title: 'Privacy policy',
  description: 'How VoltFix Energy Solutions collects, uses and protects your personal data.',
  alternates: { canonical: '/privacy' },
};

// TEMPLATE — have your lawyer review this against the Digital Personal Data Protection Act, 2023
// and your actual data processors before launch.
const UPDATED = 'December 2026'; // bump when the policy or your data practices change
export default function Privacy() {
  return (<main id="main" tabIndex={-1}><section className="page-top"><div className="wrap prose" style={{ maxWidth: 780 }}>
    <div className="eyebrow">Legal</div><h1 className="title">Privacy policy</h1>
    <p>Last updated: {UPDATED}. This policy explains what VoltFix Energy Solutions (“we”) collects when you use this website and why.</p>

    <h2>What we collect</h2>
    <ul>
      <li><strong>Booking and application forms:</strong> name, mobile number, email, city, address, service details and any notes you type. We use these only to handle your request and to offer it to professionals. Professionals who could take a booking see only the service, city and date. Your name, mobile number, address and notes are shown to the one who accepts it, until the work is completed.</li>
      <li><strong>Your account (if you create one):</strong> name, email, mobile number and whether you book services or work as a professional. Your password is never stored, only a one-way scrambled form of it (a hash) that cannot be turned back into the password. To keep you signed in we store a cookie that holds a random sign-in token (it is needed for the account to work, so it is not optional); on our side we keep only a scrambled copy of it, the browser type and when it was last used. Codes we email you are stored only in scrambled form too.</li>
      <li><strong>Identity check of professionals:</strong> if you sign up to work as a professional, your Aadhaar number, date of birth and a photo of your Aadhaar card, with your consent. We use them only to check who you are before you visit customers. They are stored encrypted, are never shown to customers and are not used for anything else. Customers are never asked for Aadhaar.</li>
      <li><strong>Ratings and complaints:</strong> the stars and comment you give a professional, and complaints you send us. The professional sees the stars; customers who booked them see the average; complaints are read only by us.</li>
      <li><strong>Professionals’ listings:</strong> services, city, experience and licence number. The customer whose booking you accept sees your name, mobile number and average rating.</li>
      <li><strong>Blocked accounts:</strong> if we block an account for misuse, we keep its email, mobile number, the reason and, for professionals, a scrambled form of the Aadhaar number, so that it cannot be opened again.</li>
      <li><strong>Solar calculator:</strong> the usage figures you enter (state, consumer type, monthly units and bill, roof area and shading).</li>
      <li><strong>Usage analytics:</strong> anonymous events such as pages viewed and buttons clicked, a random per-visit identifier, device type and page-speed measurements. No name, phone number or email is ever included.{ANALYTICS.ga && ' With your permission, Google Analytics sets cookies to measure traffic; you can decline in the banner.'}{ANALYTICS.plausible && ' We also use Plausible Analytics, which does not use cookies.'}</li>
    </ul>

    <h2>How long we keep it</h2>
    <p>Booking and application records are kept while we handle your request and for a reasonable period afterwards. Anonymous analytics events are deleted automatically after 180 days; calculator reports after 90 days. Your account is kept until you ask us to delete it; a professional’s Aadhaar details and photo are deleted with it. A sign-in ends after 30 days, or 14 days without a visit, or when you log out; ended sign-ins, email codes and unfinished sign-ups are deleted automatically within two days, notifications after 90 days.</p>

    <h2>Who we share it with</h2>
    <p>With the installer or technician assigned to your request, and with service providers that run this website (hosting, database, email delivery{ANALYTICS.ga ? ', analytics' : ''}). We do not sell your data.</p>

    <h2>Your choices</h2>
    <p>You can ask us to access, correct or delete your data, or withdraw consent, at any time by emailing <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. Your browser’s “Do Not Track” setting is respected — we send no analytics when it is on.</p>
  </div></section></main>);
}
