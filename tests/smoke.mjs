// Full-stack smoke test against a RUNNING frontend (with the backend and a database behind it):
//   BASE_URL=http://127.0.0.1:3000 npm run smoke
// Checks pages, SEO files and security headers, and that /api/* reaches the NestJS backend through the proxy.
// It makes up to 3 POST /api/bookings calls and the backend allows 5 per IP per 10 minutes, so a second run
// inside that window gets 429s. Wait it out or restart the backend (the limiter is in memory).
// Booking needs an account: set SMOKE_EMAIL and SMOKE_PASSWORD (an existing account) to also test real bookings.
// It writes real rows (bookings, an electrician, a calculator report, events): use a dev database.
const BASE = (process.env.BASE_URL || 'http://127.0.0.1:3000').replace(/\/$/, '');
let failed = 0;
const ok = (name, cond, extra = '') => { console.log(`${cond ? '✓' : '✗'} ${name}${cond ? '' : ' ' + extra}`); if (!cond) failed++; };
const req = (path, init = {}) => fetch(BASE + path, { redirect: 'manual', ...init });
const post = (path, body, headers = {}) => req(path, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const inTwoDays = new Date(Date.now() + 5.5 * 3600e3 + 2 * 86400e3).toISOString().slice(0, 10);

// ── pages ──
for (const p of ['/', '/services', '/services?city=Pune', '/compare', '/calculator', '/book', '/book?category=salon-men', '/book?role=electrician&service=Solar%20AMC', '/dashboard', '/privacy', '/admin/analytics', '/login', '/signup', '/signup?role=pro', '/forgot-password']) {
  const r = await req(p); const html = await r.text();
  ok(`GET ${p} → 200`, r.status === 200, r.status);
  ok(`  has <h1> and <main id="main">`, /<h1[\s>]/.test(html) && html.includes('id="main"'));
}
{ const r = await req('/calculator'); const html = await r.text(); ok('calculator has no AI bill upload any more', !html.includes('type="file"') && !/AI consultant/i.test(html)); }
{ const r = await req('/services'); const html = await r.text();
  ok('services page lists every category', ['id="home-cleaning"', 'id="solar"', 'id="salon-men"', 'id="packers-movers"'].every((s) => html.includes(s)) && html.includes('AC repair')); }
{ const r = await req('/book?service=AC%20repair'); const html = await r.text(); ok('book page pre-selects the service and its category from the link', /<option selected="">AC repair<\/option>/.test(html) && html.includes('<option value="ac-service" selected="">')); }
{ const r = await req('/this-does-not-exist'); ok('unknown page → 404', r.status === 404, r.status); }
{ const r = await req('/'); const h = r.headers;
  ok('security headers', h.get('x-content-type-options') === 'nosniff' && h.get('x-frame-options') === 'DENY' && !h.get('x-powered-by'));
  ok('no wildcard CORS on pages', h.get('access-control-allow-origin') !== '*'); }
{ const r = await req('/robots.txt'); const t = await r.text(); ok('robots.txt', r.ok && /Disallow: \/api\//.test(t) && /Sitemap:/.test(t)); }
{ const r = await req('/sitemap.xml'); const t = await r.text(); ok('sitemap.xml lists pages', r.ok && t.includes('/calculator')); }
{ const r = await req('/manifest.webmanifest'); ok('manifest', r.ok); }
{ const r = await req('/opengraph-image'); ok('og image', r.ok && (r.headers.get('content-type') || '').includes('image/png')); }

// ── API through the proxy (frontend → NestJS → PostgreSQL) ──
{ const r = await req('/api/health?deep=1'); const j = await r.json().catch(() => ({})); ok('backend reachable, database up', r.ok && j.db === 'up', JSON.stringify(j)); }
{ const r = await req('/api/nope'); ok('unknown API path → JSON 404', r.status === 404 && (r.headers.get('content-type') || '').includes('json'), r.status); }
{ const r = await post('/api/recommend', { state: 'Odisha', consumerType: 'Residential', monthlyUnits: 360, monthlyBill: 3200, roofArea: 400, shadowPct: 5 });
  const j = await r.json(); ok('calculator plan', r.ok && j.calc?.recommendedKw === 3 && j.calc.netCost === 117000, JSON.stringify(j).slice(0, 120)); }

const email = `smoke${Date.now()}@example.com`;
const origin = { Origin: BASE }; // what a browser on this site sends
{ const r = await post('/api/bookings', { name: 'Smoke Test', phone: '98765 43210', email, service: 'Solar AMC', city: 'Pune', date: inTwoDays }, origin);
  const j = await r.json().catch(() => ({})); ok('booking without an account is refused (401)', r.status === 401 && !j.ref, `${r.status} ${JSON.stringify(j)}`); }
if (process.env.SMOKE_EMAIL && process.env.SMOKE_PASSWORD) {
const login = await post('/api/auth/login', { email: process.env.SMOKE_EMAIL, password: process.env.SMOKE_PASSWORD }, origin);
const cookie = (login.headers.get('set-cookie') || '').split(';')[0];
ok('login with the smoke account', login.status === 200 && !!cookie, login.status);
const member = { ...origin, Cookie: cookie };
let ref;
{ const r = await post('/api/bookings', { name: 'Smoke Test', phone: '98765 43210', email, service: 'Solar AMC', city: 'Pune', date: inTwoDays }, member);
  const j = await r.json(); ref = j.ref; ok('booking from the site is accepted (CSRF check passes)', r.status === 201 && /^VF-[A-Z0-9]{8}$/.test(ref || ''), JSON.stringify(j)); }
{ const r = await post('/api/bookings', { name: 'Smoke Test', phone: '98765 43210', email, service: "Men's haircut", city: 'Mumbai', date: inTwoDays }, member);
  ok('booking for a non-solar home service is accepted', r.status === 201, r.status); }
{ const r = await post('/api/bookings', { name: 'x', phone: '1', email: 'bad', service: 'Teleport repair', city: 'nowhere', date: '2020-01-01' }, member);
  const j = await r.json(); ok('validation errors come back per field (incl. a service not in the catalog)', r.status === 400 && Object.keys(j.fields || {}).length >= 4 && 'service' in j.fields, JSON.stringify(j)); }
{ const r = await post('/api/bookings/lookup', { items: [{ ref, email }] }, origin); const j = await r.json();
  ok('my bookings: lookup with ref + email, no phone leaked', j.bookings?.length === 1 && !('phone' in j.bookings[0]), JSON.stringify(j)); }
} else console.log('- real bookings skipped: set SMOKE_EMAIL and SMOKE_PASSWORD to test them');
{ const r = await post('/api/electricians', { name: 'Smoke Pro', phone: '9876543210', email, city: 'Delhi NCR', skills: 'wiring', experience: 4 }, origin); ok('electrician application', r.status === 201, r.status); }
{ const r = await post('/api/contact', { name: 'Evil', phone: '9876543210', message: 'Hello there' }, { Origin: 'https://evil.example' }); ok('cross-site POST rejected (403)', r.status === 403, r.status); }
{ const r = await post('/api/events', { events: [{ name: 'pageview', path: '/', sid: 'smoke12345', props: { source: 'smoke' } }] }, origin); ok('analytics events (204)', r.status === 204, r.status); }
{ const r = await post('/api/events', { events: [
    { name: 'location_search', path: '/', sid: 'smoke12345', props: { city: 'Pune', matched: 'yes' } },
    { name: 'service_search', path: '/services', sid: 'smoke12345', props: { q: 'ac', results: '4' } },
  ] }, origin); ok('search events accepted (204)', r.status === 204, r.status); }
// ── accounts ──
{ const r = await req('/api/auth/me'); const j = await r.json().catch(() => ({})); ok('auth: signed-out visitor gets { user: null } (200, no console error)', r.status === 200 && j.user === null, JSON.stringify(j)); }
{ const r = await post('/api/auth/login', { email: `nobody${Date.now()}@example.com`, password: 'wrong-password-1' }, origin); const j = await r.json();
  ok('auth: wrong login → 401 with a generic message, no cookie', r.status === 401 && j.error === 'Email or password is incorrect.' && !r.headers.get('set-cookie'), JSON.stringify(j)); }
{ const r = await post('/api/auth/signup', { name: 'Smoke', email: `smoke${Date.now()}@example.com`, phone: '9876543210', password: 'password123' }, origin); const j = await r.json();
  ok('auth: sign-up refuses a common password per field', r.status === 400 && /common/.test(j.fields?.password || ''), JSON.stringify(j)); }
{ const r = await post('/api/auth/login', { email: 'a@b.co', password: 'x' }, { Origin: 'https://evil.example' }); ok('auth: cross-site login POST → 403', r.status === 403, r.status); }
{ const r = await req('/api/bookings/mine'); ok('auth: my bookings needs a session (401)', r.status === 401, r.status); }
{ const r = await req('/robots.txt'); const t = await r.text(); ok('robots.txt keeps /account out of search', /Disallow: \/account/.test(t)); }
{ const r = await req('/api/analytics/summary'); ok('analytics summary needs the admin token', r.status === 401 || r.status === 503, r.status); }
if (process.env.ADMIN_TOKEN) { const r = await req('/api/analytics/summary?days=1', { headers: { Authorization: `Bearer ${process.env.ADMIN_TOKEN}` } }); const j = await r.json(); ok('analytics summary with token', r.ok && j.totals?.events >= 1, JSON.stringify(j).slice(0, 100)); }

console.log(failed ? `\n${failed} check(s) FAILED` : '\nAll smoke checks passed');
process.exit(failed ? 1 : 0);
