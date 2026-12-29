'use client';
import { useEffect } from 'react';
import { track } from '@/lib/analytics';

export default function Error({ error, reset }) {
  useEffect(() => { track('js_error', { message: error?.message || 'render error', src: 'error-boundary' }); }, [error]);
  return (<main id="main" tabIndex={-1}><section className="page-top"><div className="wrap">
    <div className="eyebrow">Something went wrong</div><h1 className="title">We hit a snag</h1>
    <p className="lead mb-8">The page failed to load. Please try again — if it keeps happening, email us and we’ll sort it out.</p>
    <button className="btn" onClick={() => reset()}>Try again</button>
  </div></section></main>);
}
