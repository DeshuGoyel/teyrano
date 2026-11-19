# Private storage and owner/agent onboarding

No real owner permission or property details were supplied. Do not seed public
listings, borrow photos, assert permission for somebody else, or contact providers.

## Supabase setup (backend only)

1. In your Supabase project, open **Storage → New bucket**. Name it
   `teyrano-private`. Keep **Public bucket OFF**. Set an 8 MiB per-file limit for
   onboarding/photo uploads if this bucket is dedicated to those; documents and
   account exports can require a higher limit (the transport supports up to 32 MiB).
   Check current free-tier quotas; this code creates no paid resource.
2. Under the project API settings, find the HTTPS project URL and server-only
   service-role credential. Do not paste the credential into chat, Git, the
   frontend, `VITE_*`, or Cloudflare build variables. The disabled Data API may
   remain disabled; file requests use the separate Storage API.
3. In **Render → backend service → Environment**, configure:

   ```dotenv
   STORAGE_BACKEND=supabase
   SUPABASE_URL=https://PROJECT_REF.supabase.co
   SUPABASE_STORAGE_BUCKET=teyrano-private
   SUPABASE_SERVICE_ROLE_KEY=<server-only secret>
   ```

   Save and restart/redeploy only the backend. No database URL change is needed.
   A public/missing bucket produces storage-unavailable responses; no disk fallback.
4. Use a synthetic test image and permission PDF first. Sign in at
   `/app.html#/owner-intake`, save a private draft, and confirm you have permission
   to upload those synthetic files. Upload and download them. Another normal
   account must receive 404 for the file URL. The admin can review the application.
   Do not represent these fixtures as real property or submit fake public inventory.
5. Check `/api/v1/health` storage status: `supabase:private` means the backend
   confirmed the bucket is private. It does not prove upload, recovery, retention,
   legal compliance or an entire workflow. Record actual upload/download/erasure
   checks separately before allowing real documents.
6. Backups remain a separate responsibility. `storage_backup.py` supports local
   files, not remote Supabase objects. Plan and actually test a remote-file restore.
   Do not change project/bucket while stored references point to the previous one;
   the adapter refuses rerouting. Copying the database alone does not copy files.

## Onboarding flow

Sign in → **Owner / Agent Onboarding** → enter actual property facts → **Save
private draft**. A draft needs no rights assertion. Availability defaults to
unknown. No exact address or identity document belongs in the free-text facts.

When actual permission is available, confirm the rights statement, upload a real
photo and private permission evidence, then explicitly **Submit for review**.
The statement records what the provider asserted; the platform has not independently
verified ownership. Applications and files remain private.

An existing platform admin uses the same view's private review queue, downloads
evidence, and records approval, requested changes or rejection with a reason.
Self-review is refused. Approval does **not** create or publish a listing. Moving
approved facts/photos into a listing draft and the separate publication-consent
review remain operator work through the existing listing workflow; automatic
conversion/publishing is not implemented in this slice. Do not call this a complete
self-service publication flow.

## Notifications and remaining work

`/app.html#/notifications` shows account-scoped activity and unread counts, with
manual refresh and read receipts. Viewing changes, issue review and onboarding
submission/review record generic notifications in the same transaction as the
change. Empty/error states do not display fabricated updates or unread counts.

Notification email is **not enabled or implemented** in this slice. Secure account
recovery SMTP remains separate. Mailbox verification, per-user alert consent and a
durable dispatch queue are required before adding optional alert email; no provider
messages were sent in this implementation.

Automated Storage tests use mocked HTTP. A real hosted private bucket/key and real
provider permissions were not available, so no hosted Storage result is claimed.
