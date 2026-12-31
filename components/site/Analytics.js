'use client';
import { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import Script from 'next/script';
import { usePathname } from 'next/navigation';
import { useReportWebVitals } from 'next/web-vitals';
import { ANALYTICS } from '@/lib/site';
import { track, attribution, getConsent, setConsent, installErrorTracking, dnt } from '@/lib/analytics';

function Tracker() {
  const pathname = usePathname();

  // One pageview per route change (works for client-side navigation too).
  useEffect(() => {
    const first = !window.__vfFirstPv;
    window.__vfFirstPv = true;
    if (!pathname.startsWith('/admin')) track('pageview', first ? attribution() : {});
  }, [pathname]);

  // Declarative click tracking: <a data-track="cta_click" data-track-label="hero_compare"> works in
  // server components without making them client components.
  useEffect(() => {
    installErrorTracking();
    const onClick = (e) => {
      const el = e.target.closest?.('[data-track]');
      if (el) {
        track(el.dataset.track, { label: el.dataset.trackLabel, where: el.dataset.trackWhere, href: el.getAttribute('href') || undefined });
        return;
      }
      const a = e.target.closest?.('a[href]');
      if (a && a.host && a.host !== location.host && /^https?:$/.test(a.protocol)) track('outbound_click', { href: a.href.slice(0, 200) });
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  // Stable callback: Next re-subscribes if the function identity changes, which double-reports vitals.
  const onVital = useCallback((m) => {
    // CLS is a tiny float; ×1000 keeps it as an integer for aggregation.
    track('web_vital', { metric: m.name, value: Math.round(m.name === 'CLS' ? m.value * 1000 : m.value), rating: m.rating });
  }, []);
  useReportWebVitals(onVital);
  return null;
}

function ConsentBanner() {
  const [show, setShow] = useState(false);
  useEffect(() => { setShow(Boolean(ANALYTICS.ga) && !dnt() && getConsent() === null); }, []);
  if (!show) return null;
  const choose = (v) => { setConsent(v); setShow(false); };
  return (
    <div role="dialog" aria-label="Cookie preferences" className="consent">
      <p>We use Google Analytics cookies to understand how the site is used and improve it. Essential features work without them. <Link href="/privacy">Privacy policy</Link></p>
      <div className="flex gap-3">
        <button className="btn btn-sm btn-ghost" onClick={() => choose('denied')}>Decline</button>
        <button className="btn btn-sm" onClick={() => choose('granted')}>Accept</button>
      </div>
    </div>
  );
}

export default function Analytics() {
  const { ga, plausible } = ANALYTICS;
  return (<>
    {ga && (<>
      {/* Consent Mode v2: analytics storage is DENIED until the visitor accepts. */}
      <Script id="ga-init" strategy="afterInteractive">{`
        window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;
        gtag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',wait_for_update:500});
        try{if(localStorage.getItem('vf_consent')==='granted')gtag('consent','update',{analytics_storage:'granted'});}catch(e){}
        gtag('js',new Date());gtag('config','${ga}',{send_page_view:false,anonymize_ip:true,allow_google_signals:false});
      `}</Script>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${ga}`} strategy="afterInteractive" />
    </>)}
    {plausible && <Script defer data-domain={plausible} src="https://plausible.io/js/script.tagged-events.js" strategy="afterInteractive" />}
    {plausible && <Script id="plausible-queue" strategy="afterInteractive">{`window.plausible=window.plausible||function(){(window.plausible.q=window.plausible.q||[]).push(arguments)}`}</Script>}
    <Suspense fallback={null}><Tracker /></Suspense>
    <ConsentBanner />
  </>);
}
