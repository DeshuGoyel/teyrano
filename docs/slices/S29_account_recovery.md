# S29 — Account recovery

Scope: existing forgot/reset API, TLS SMTP configuration and transport, console
recovery UI, recovery rate limiting, release preflight and transport/browser tests.
No schema changes, other account permissions remain unchanged. User authorized
the next feasible readiness work; no push, deployment or external messages.

Implemented SMTP STARTTLS/implicit TLS with certificate validation, authentication
after TLS, bounded timeouts and redacted failure logs. Recovery delivery runs after
the account-neutral response as an in-process background task. No token is logged,
including in development. The existing single-use token/expiry, password policy,
session invalidation and audit behavior remain covered by backend recovery tests.

The reset URL must target the console `#/reset-password` route; HTTPS is required
in production. Reset material stays in memory and is removed from browser history
on mount. Forms expose busy/error/success states, confirmation and sign-in return.

SMTP acceptance does not establish inbox delivery. Tasks are best effort, not a
durable queue; an interrupted process can lose delivery and the user must request
again. No real SMTP account was configured and no email was sent. Launch still
requires sender setup, a real inbox/reset smoke and `LAUNCH_RECOVERY_TEST_REFERENCE`.
Production validation errors hide their input to avoid revealing SMTP secrets.

Validation: full backend 530 passing, frontend unit 147 passing, browser 188 passing
and 3 conditional inventory skips. Lint/build/design and SEO checks pass. OpenAPI
copies refreshed; Alembic remains at the single existing revision 023.
