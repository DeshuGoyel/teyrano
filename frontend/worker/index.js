// Explicit Workers adapter for the already-tested Pages API proxy.
import { onRequest } from '../functions/api/[[path]].js';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
      return onRequest({ request, env });
    }
    if (!env.ASSETS) return new Response('Site temporarily unavailable.', { status: 503 });
    // This is an MPA, not an SPA. Resolve directory index files only; unknown
    // files still receive the asset binding's actual 404 page/status.
    if (url.pathname === '/buy') {
      url.pathname = '/buy/';
      return Response.redirect(url.toString(), 308);
    }
    if (url.pathname.endsWith('/')) {
      url.pathname += 'index.html';
      return env.ASSETS.fetch(new Request(url, request));
    }
    return env.ASSETS.fetch(request);
  },
};
