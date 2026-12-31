// Thin proxy: the browser keeps calling /api/* on the website's own origin (no CORS, the CSP stays
// `connect-src 'self'`), and this route forwards each call to the NestJS backend at API_URL.
//
// Why a route handler and not a next.config.js rewrite: rewrites to another host do not forward the
// visitor's IP, so the backend would rate-limit every visitor as one. Here the client IP is passed on
// in X-Forwarded-For, and API_URL is read at runtime (no rebuild when the backend moves).
import { isIP } from 'node:net';

export const dynamic = 'force-dynamic';

const API_URL = (process.env.API_URL || 'http://localhost:4000').replace(/\/+$/, '');
// The backend accepts 32 KB, and 3 MB for a sign-up (a professional's carries a photo). Anything bigger is refused here already.
const maxBody = (path) => (path.join('/') === 'auth/signup' ? 3 * 1024 * 1024 : 64 * 1024);
// `cookie` carries the sign-in session (an HttpOnly cookie the backend sets through this proxy).
// X-Forwarded-For is NOT copied: anyone can send one. It is rebuilt below from the trusted part.
const FORWARD_REQUEST = ['accept', 'authorization', 'content-type', 'cookie', 'origin', 'user-agent'];

// The visitor's IP, which the backend's rate limits count by. Next.js fills X-Forwarded-For with the
// socket address only when the request has none, so a visitor could put any address there. Only
// entries appended by the reverse proxies in front of this server can be trusted:
//   TRUSTED_PROXY_HOPS=1  one nginx / Caddy / load balancer in front (default; production needs one)
//   TRUSTED_PROXY_HOPS=2  e.g. Cloudflare → nginx → Next.js
//   CLIENT_IP_HEADER=cf-connecting-ip  read the IP from that header instead (only if this server
//                                       accepts traffic from that proxy alone)
const HOPS = Math.max(1, Number.parseInt(process.env.TRUSTED_PROXY_HOPS || '1', 10) || 1);
const IP_HEADER = (process.env.CLIENT_IP_HEADER || '').trim().toLowerCase();
function clientIp(headers) {
  const pick = IP_HEADER ? headers.get(IP_HEADER) : null;
  const list = (pick || headers.get('x-forwarded-for') || '').split(',').map((s) => s.trim()).filter(Boolean);
  const ip = (pick ? list[0] : list[list.length - HOPS]) || '';
  return isIP(ip) ? ip : '';
}
// The same value as PROXY_SECRET of the backend: proves that a call comes from this server, so the backend can
// refuse everybody else and trust the visitor's IP sent with it. Server-side only, never NEXT_PUBLIC_.
const PROXY_SECRET = (process.env.PROXY_SECRET || '').trim();
const FORWARD_RESPONSE = ['cache-control', 'content-type', 'retry-after'];

const fail = (status, error) => Response.json({ error }, { status, headers: { 'Cache-Control': 'no-store' } });

async function proxy(req, { params }) {
  const { path = [] } = await params;
  const url = new URL(req.url);
  const target = `${API_URL}/api/${path.map(encodeURIComponent).join('/')}${url.search}`;

  const headers = new Headers();
  for (const h of FORWARD_REQUEST) {
    const v = req.headers.get(h);
    if (v) headers.set(h, v);
  }
  const ip = clientIp(req.headers);
  if (ip) headers.set('x-forwarded-for', ip);
  if (PROXY_SECRET) {
    headers.set('x-proxy-secret', PROXY_SECRET);
    if (ip) headers.set('x-client-ip', ip);
  }
  // Lets the backend's CSRF check recognise requests that come from this site.
  headers.set('x-forwarded-host', req.headers.get('x-forwarded-host') || req.headers.get('host') || url.host);
  headers.set('x-forwarded-proto', req.headers.get('x-forwarded-proto') || url.protocol.replace(':', ''));

  let body;
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    const max = maxBody(path);
    if (Number(req.headers.get('content-length') || 0) > max) return fail(413, 'Request is too large.');
    body = await req.arrayBuffer();
    if (body.byteLength > max) return fail(413, 'Request is too large.');
  }

  let res;
  try {
    res = await fetch(target, { method: req.method, headers, body, redirect: 'manual', cache: 'no-store', signal: AbortSignal.timeout(15000) });
  } catch (e) {
    console.error(JSON.stringify({ level: 'error', msg: 'backend unreachable', target: `${API_URL}/api/${path.join('/')}`, error: e?.message }));
    return fail(502, 'The service is temporarily unavailable. Please try again in a moment.');
  }

  const out = new Headers();
  for (const h of FORWARD_RESPONSE) {
    const v = res.headers.get(h);
    if (v) out.set(h, v);
  }
  // Each Set-Cookie must stay a header of its own (they cannot be joined with commas).
  for (const c of res.headers.getSetCookie()) out.append('set-cookie', c);
  return new Response(res.status === 204 || req.method === 'HEAD' ? null : res.body, { status: res.status, headers: out });
}

export { proxy as GET, proxy as HEAD, proxy as POST, proxy as PUT, proxy as PATCH, proxy as DELETE, proxy as OPTIONS };
