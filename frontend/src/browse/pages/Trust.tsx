// P06 Trust & static pages (how-we-verify / about / partners / press / contact / help /
// legal). Honest stubs with real intent copy: they describe the design, never claim an
// operating capability this preview does not have. No forms are wired - each says so.
const PAGES: Record<string, { title: string; secs: [string, string][] }> = {
  'how-we-verify': {
    title: 'How we verify',
    secs: [
      ['The seven checks', 'The intended checklist has up to seven categories: title, encumbrance, RERA/DLD status, approvals, developer history, litigation and utility dues. These preview rows are illustrations, not registry results. The current catalogue shows only check records actually filed, with a source and date when provided; a filed entry does not prove an independent third-party check.'],
      ['What "verified" will require', 'A future independently verified check needs a retrievable source, reviewer and date, plus a defined review process. This preview does not supply that proof; its sample rows only demonstrate status designs.'],
      ['Who reviews the rules', 'Qualified local-counsel review is planned, not connected here. The rule sets are simplified, version-labelled illustrations; displayed dates identify sample data, not legal approval. No live registry figures are connected.'],
    ],
  },
  about: {
    title: 'About Teyrano',
    secs: [
      ['The problem', 'Buying a home across borders means six different websites, none of which tell you the true all-in cost or whether your passport even allows the purchase.'],
      ['The approach', 'One surface: search, an all-in price in your currency, an eligibility answer for your passport, and a verification checklist that shows bad news as clearly as good.'],
      ['This preview', 'What you are browsing is a design preview built from sample data — homes, prices, fees and check states are illustrations, and photos are placeholders.'],
    ],
  },
  partners: {
    title: 'Partners',
    secs: [
      ['Who partners do', 'The plan is a network of local law firms, registered brokers and escrow providers in each market. Listing, legal, escrow and Teyrano remain separate — an agent can never mark a check verified.'],
      ['Status', 'Partner programs are not open in this preview. This page is a stated design intent, not a live directory.'],
    ],
  },
  press: {
    title: 'Press',
    secs: [
      ['Positioning', 'Teyrano is a cross-border property intelligence app: know everything before you pay.'],
      ['Assets & contacts', 'Press kit and spokesperson requests are handled directly via the contact details below. Nothing on this page is wired; reach the team through the real channels when they exist.'],
    ],
  },
  contact: {
    title: 'Contact',
    secs: [
      ['How to reach us', 'In the real app: in-app messaging plus hello@teyrano.com. This preview has no contact form — any button here only shows a demo toast, so please use the email above.'],
      ['Response scope', 'Teyrano does not take custody of deposits or give regulated legal advice; it surfaces verified information and connects you to licensed local professionals.'],
    ],
  },
  help: {
    title: 'Help',
    secs: [
      ['Using the preview', 'Pick your passport and currency in the lens bar under the header — prices, eligibility chips and filters all change with it. Saved and compare lists last for this browser session only.'],
      ['What works, what does not', 'Search, cost estimates and the compare table work on sample data. Booking visits, saving accounts and contact forms are not wired in this preview and always say so on screen.'],
    ],
  },
  legal: {
    title: 'Terms & privacy',
    secs: [
      ['Sample-data notice', 'Every listing, price, fee and check state in this preview is sample data marked as such. Do not make financial decisions from it.'],
      ['Privacy in this build', 'The preview stores your passport/currency lens in this browser\'s localStorage and keeps saved/compare lists in memory for the session. In the full workspace console, inquiries, offer records, and uploaded KYC documents are isolated per workspace with tamper-evident audit logs.'],
      ['Full Terms & Privacy Notice', 'Pilot terms and privacy notice (v2026-11-16-v1) are available at /legal.html. Local legal review and an external grievance contact are still required before public market launch.'],
      ['Not advice', 'Nothing here is legal, tax or investment advice. Rules change without notice; confirm with licensed professionals before paying.'],
    ],
  },
};

export const TRUST_PAGES = PAGES;

export function TrustPage({ slug }: { slug: string }) {
  const page = PAGES[slug];
  if (!page) return null;
  return (
    <main className="w" style={{ paddingTop: 28, paddingBottom: 40 }}>
      <div style={{ maxWidth: 720 }}>
        <h1 style={{ fontSize: 30, letterSpacing: '-.03em', fontWeight: 800 }}>{page.title}</h1>
        {page.secs.map(([h, body]) => (
          <section key={h} style={{ marginTop: 22 }}>
            <h2 style={{ fontSize: 18, marginBottom: 6 }}>{h}</h2>
            <p style={{ color: 'var(--b-ink-2)', lineHeight: 1.6 }}>{body}</p>
          </section>
        ))}
      </div>
    </main>
  );
}
