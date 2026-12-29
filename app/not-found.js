import Link from 'next/link';

export const metadata = { title: 'Page not found', robots: { index: false } };
export default function NotFound() {
  return (<main id="main" tabIndex={-1}><section className="page-top"><div className="wrap">
    <div className="eyebrow">404</div><h1 className="title">That page doesn’t exist</h1>
    <p className="lead mb-8">The link may be old or mistyped. Here are the most useful places to go next.</p>
    <div className="flex flex-wrap gap-4"><Link href="/" className="btn">Home</Link><Link href="/calculator" className="btn btn-ghost">Solar calculator</Link><Link href="/book" className="btn btn-ghost">Book a service</Link></div>
  </div></section></main>);
}
