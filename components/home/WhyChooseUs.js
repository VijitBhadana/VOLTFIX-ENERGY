import { BadgeCheck, Check, Headset, IndianRupee, MapPin, MessageCircle, Phone, ReceiptText, ShieldCheck, Timer, UserRoundCheck } from 'lucide-react';
import PhoneDemo from './PhoneDemo';
import './why.css';

// "Why Choose Us": the four reasons as rows of large capsules, icon discs and photos on the left,
// and a phone that plays through a booking on the right. Rows open from alternate sides when they
// scroll into view (Reveal.js marks the row, why.css moves what is inside it). data-live: the endless
// movements in here run only while the section is on screen.
const reasons = [
  ['Verified Professionals', 'Background-checked & certified experts'],
  ['Fast Doorstep Service', 'Our technicians arrive within 60 minutes'],
  ['Affordable Pricing', 'Transparent quotes, zero hidden fees'],
  ['Trusted & Reliable', '100% satisfaction guarantee with 24/7 support'],
];

const Disc = ({ icon: Icon, tone, i }) => <span className={`why-in why-disc why-${tone}`} style={{ '--i': i }}><Icon aria-hidden="true" strokeWidth={2} /></span>;
// a face cut out of one of the 4:3 service photos: x, y is its centre in percent, zoom how far in
const Face = ({ photo, x, y, zoom }) => (
  <span className="why-face"><img src={`/img/services/${photo}-400.webp`} alt="" width={400} height={300} loading="lazy" decoding="async" style={{ width: `${zoom * 133.33}%`, height: `${zoom * 100}%`, left: `${50 - x * zoom * 1.3333}%`, top: `${50 - y * zoom}%` }} /></span>
);

export default function WhyChooseUs() {
  return (
    <section id="why-us" className="later !pt-4 [--h:1360px] md:[--h:1430px] lg:[--h:780px]" data-live>
      <div className="wrap grid items-center gap-10 sm:gap-14 lg:grid-cols-[minmax(0,1.22fr)_minmax(0,1fr)] lg:gap-10">
        <div className="why-left">
          <h2 className="title underline-accent">Why Choose Us</h2>
          <div className="why-rows" aria-hidden="true">
            <div className="why-row" data-reveal>
              <span className="why-in why-pill why-mint" style={{ '--i': 0 }}><b>Verified pros</b></span>
              <Disc icon={BadgeCheck} tone="blue" i={2} /><Disc icon={UserRoundCheck} tone="violet" i={3} /><Disc icon={ShieldCheck} tone="orange" i={4} />
            </div>
            <div className="why-row why-from-right" data-reveal>
              <span className="why-in why-pill why-sky" style={{ '--i': 3 }}><span className="why-tile"><Timer strokeWidth={2.4} /></span></span>
              <span className="why-in why-pill why-white" style={{ '--i': 1 }}><b>in 60 minutes</b></span>
              <Disc icon={MapPin} tone="green" i={0} />
            </div>
            <div className="why-row" data-reveal>
              <span className="why-in why-disc why-photo" style={{ '--i': 0 }}><Face photo="electrical" x={31} y={36} zoom={1.9} /></span>
              <span className="why-in why-word" style={{ '--i': 1 }}><b>fair prices.</b></span>
              <span className="why-in why-pill why-amber" style={{ '--i': 3 }}>
                <IndianRupee className="why-track-icon" strokeWidth={2.2} /><ReceiptText className="why-track-icon" strokeWidth={2.2} />
                <span className="why-slider"><Face photo="pest-control" x={76} y={25} zoom={2.6} /></span>
              </span>
            </div>
            <div className="why-row why-from-right" data-reveal>
              <Disc icon={Headset} tone="violet" i={3} /><Disc icon={Phone} tone="blue" i={2} />
              <span className="why-in why-pill why-deep" style={{ '--i': 1 }}><b>24/7 support</b></span>
              <Disc icon={MessageCircle} tone="green" i={0} />
            </div>
          </div>
          <ul className="why-notes">
            {reasons.map(([title, text]) => (
              <li key={title} data-reveal><Check size={17} strokeWidth={2.6} aria-hidden="true" /><div><h3>{title}</h3><p>{text}</p></div></li>
            ))}
          </ul>
        </div>
        <PhoneDemo />
      </div>
    </section>
  );
}
