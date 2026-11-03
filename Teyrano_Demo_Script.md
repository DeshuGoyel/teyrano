# Teyrano — Live Demo Script

A click-path you can run in front of an investor or a pilot brokerage **on the current
dev/mock build**. It only walks screens that actually work today, and says out loud what
is real versus what is simulated — that honesty *is* the pitch, so never paper over it.

## Before you present

- Run the app locally (PowerShell):
  - `./run_dev.ps1`  (or `start_backend.bat` + `start_frontend.bat`)
  - Demo mode is driven by `VITE_USE_MOCK`; if it is on, the catalogue shows a **"Demo
    data"** banner and the Property Catalogue tab reads **"Demo"**, not "Live". Leave
    that label on screen — it is a feature, and `design_audit.py` fails the build without it.
- Have the **Agent / Broker** role and the **India** hub selected at the top-left switchers.
- Say this first, in one line: *"Every answer in this app is stamped with whether a model
  produced it and which one. If nothing did, the app refuses to pretend."*

## The path (about 6–8 minutes)

1. **Intelligence Telemetry** (`dashboard`)
   Open on the operating picture. Frame: this is one workspace, isolated from every other.

2. **Property Catalogue** (`properties`)
   Point at the **Demo / Live** chip and the **Example** marker on cards.
   Say: *"In demo this is fixture inventory; in production only consent-imported, real
   inventory renders. We never publish invented listings."*

3. **Agent Console** (`ai-agent`) — the centerpiece
   Ask it something. Note the **provenance label** the view shows on its own surface.
   Be straight about it: *"This console currently answers from keyword-matched templates,
   so it does not claim 'AI' here. The rule underneath the whole product is: no model ran
   = no AI label and no fake citations. That guard is already enforced and tested."*

4. **Broker OS & CRM** (`crm`)
   Show the lead pipeline. This is the broker's daily working surface.

5. **Deal Room & Escrow** (`deal-room`)
   Walk the escrow gate logic. Say: *"The ledger, the admin gates and the integrity-gated
   release are real code. Seven registry checks start as UNVERIFIED — the guarantee is
   earned, never asserted. The payment checkout you'd click here is still on labelled mock
   keys until we connect live Stripe/Razorpay."*

6. **Cross-Border Desk** (`invest`) + the **hub switcher** (India / UAE / UK / USA / Singapore)
   Switch hubs and point at the currency change and the all-in-cost / FX ranking.
   This is the India-first, multi-currency differentiator.

7. **Trust & Safety Desk** (`safety-desk`)
   Show the paralegal verification queue, upload-deed, audit badge and certificate.

8. **Memory & Consent** (`memory`) and **Compliance & Settings** (`settings`)
   Show privacy self-service: data export and deletion (request / cancel / execute),
   workspace tenancy and role controls. Frame: *"Users can actually pull their data out."*

9. **Wallet & Plans** (`monetization`) + **Verification Vault** (`library`) +
   **Workflow Automations** (`automations`)
   Quick pass to show monetization surface, the document vault, and n8n automation hooks.

## What to say when asked "is this live / are you making money?"

Do not bluff. The honest answer:

- **Shipping & tested:** the product surface, AI provenance/honesty guards, escrow ledger
  logic, consent-only intake, privacy self-service, all-in-cost + FX ranking.
- **Integration-ready, awaiting input (not built/no creds yet):** live payment keys
  (Stripe/Razorpay), funded AI (Novita is wired but blocked on account balance), embeddings
  + pgvector to switch on RAG, a registry/KYC data source, RERA/legal sign-off on escrow,
  managed production infra.

Anything you cannot point to on screen or in the API, say as *"designed to"*, never in the
present tense.

## Optional: show the consent-only intake (backend)

If asked where inventory comes from legally:
- `bundle_extracted_from_html/teyrano_firecrawl_import.py` requires `--i-own-this-site` /
  `--permission`, respects robots.txt, and **blocklists scraping-forbidden portals**.
- It feeds `POST /api/v1/imports/`, which records source + consent provenance, de-dupes,
  and holds rows in a **pending-review** queue before anything goes live.
