# S34 follow-up — Cloudflare upload rejects 404 redirect metadata

Operator logs show Vite 7.3.8 built successfully and explicit Worker configuration
loaded. Cloudflare then rejected versions upload with API error 100324 because
public/_redirects contained a Netlify-style status 404. The earlier local dry-run
and workerd checks did not perform server-side metadata validation. The earlier
statement that this was harmless was incorrect; this hosted log supersedes it.

Plan: remove the unsupported rule, retain the native 404-page asset config and
public/404.html, test Cloudflare's accepted redirect status set and actual browser
404 response, rerun frontend checks, and push the existing staging branch. No API,
database, authentication or listing logic changes. No new application is required.

The shared redirects file now contains explanatory comments only. Pages and Workers
both rely on their native missing-page handling. A regression case rejects any
future redirect status outside Cloudflare's documented accepted values. The Worker
name override from the operator log remains --name teyrano; keep that deploy command.

Verification: lint, 175 unit tests, TypeScript/Vite build, design/SEO audits and
Wrangler 4.164.0 explicit-config dry-run passed. Redirect metadata validation
reproduced the prior rejected status [404] and finds none in the fixed built file.
The first browser run had 189 passes and one missing-heading failure while another
build rewrote dist concurrently. A complete isolated rerun passed 190 with three
conditional inventory skips, including the prior failure and the actual missing
URL 404 check. Backend was unchanged; its previous 551-pass result was not rerun
for this static hosting fix. Cloudflare's actual upload still needs a hosted build;
a dry-run cannot validate the server-side API operation that originally rejected it.
