// Cloudflare Pages Function. Only API traffic invokes this function.
// API_ORIGIN is a server-side binding; browser code cannot select the upstream.
const HOP_HEADERS = ['connection', 'keep-alive', 'proxy-authenticate', 'proxy-authorization',
  'te', 'trailer', 'transfer-encoding', 'upgrade', 'host'];

function failure(status) {
  return Response.json({ detail: 'Data service unavailable. Please retry.' }, {
    status, headers: { 'Cache-Control': 'no-store' },
  });
}

export async function onRequest({ request, env }) {
  const incoming = new URL(request.url);
  if (incoming.pathname !== '/api' && !incoming.pathname.startsWith('/api/')) return failure(404);
  let upstream;
  try {
    upstream = new URL(env.API_ORIGIN);
    if (upstream.protocol !== 'https:' || upstream.username || upstream.password || upstream.search || upstream.hash
      || upstream.pathname !== '/' || upstream.origin === incoming.origin
      || ['localhost', '127.0.0.1', '[::1]'].includes(upstream.hostname)) return failure(503);
  } catch { return failure(503); }
  const origin = upstream.origin;
  upstream.pathname = incoming.pathname;
  upstream.search = incoming.search;
  const headers = new Headers(request.headers);
  const connectionHeaders = (headers.get('connection') || '').split(',').map((value) => value.trim()).filter(Boolean);
  for (const name of [...HOP_HEADERS, ...connectionHeaders, 'forwarded', 'x-forwarded-for', 'x-forwarded-host', 'x-forwarded-proto']) headers.delete(name);
  headers.set('X-Forwarded-Host', incoming.host);
  headers.set('X-Forwarded-Proto', incoming.protocol.slice(0, -1));
  try {
    const response = await fetch(upstream.toString(), {
      method: request.method, headers,
      body: ['GET', 'HEAD'].includes(request.method) ? undefined : request.body,
      duplex: 'half',
      redirect: 'manual', signal: AbortSignal.timeout(25000),
      // Prevent any API response, including authenticated GET, entering edge cache.
      cache: 'no-store',
    });
    const outgoing = new Headers(response.headers);
    for (const name of HOP_HEADERS) outgoing.delete(name);
    outgoing.delete('cdn-cache-control');
    outgoing.delete('cloudflare-cdn-cache-control');
    outgoing.set('Cache-Control', 'no-store');
    const location = outgoing.get('location');
    if (location) {
      const redirect = new URL(location, upstream);
      // Keep API canonical-slash redirects same-origin. External OAuth redirects
      // are returned to the browser; fetch never forwards credentials to them.
      if (redirect.origin === origin) outgoing.set('Location', incoming.origin + redirect.pathname + redirect.search + redirect.hash);
    }
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers: outgoing });
  } catch { return failure(502); }
}
