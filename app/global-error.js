'use client';
// Last-resort boundary (replaces the root layout), so it must be self-contained.
export default function GlobalError({ reset }) {
  return (<html lang="en"><body style={{ margin: 0, minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#060a09', color: '#f2f5f3', fontFamily: 'system-ui, sans-serif', textAlign: 'center', padding: 24 }}>
    <div><h1 style={{ fontSize: 28, marginBottom: 12 }}>VoltFix is having a problem</h1><p style={{ color: '#a3ada8', marginBottom: 24 }}>Please reload the page. If it persists, try again in a few minutes.</p>
      <button onClick={() => reset()} style={{ background: '#197f3e', color: '#fff', border: 0, borderRadius: 8, padding: '14px 26px', fontWeight: 600, cursor: 'pointer' }}>Reload</button></div>
  </body></html>);
}
