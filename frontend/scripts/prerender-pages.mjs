// Prerender templates for the S23 crawl surface: one real HTML file per city with
// ACTIVE inventory, one per home. These are the pages a search engine can index;
// `index.html` renders its routes from `#/hash`, which never reaches a crawler.
//
// The data comes from `backend/dump_inventory.py`, which reads the database the API
// serves. Nothing here invents a number: every sentence is built from a field that
// exists in the snapshot, and an empty snapshot means the build emits no pages at
// all. A city with no recorded check says so out loud - "not checked yet" is the
// product's actual claim, and it is the one a buyer can hold us to.
//
// Design tokens are inlined rather than imported: a prerendered page has to render
// correctly with no JS and no network, and `dist/assets/*.css` is not allowed to be
// a dependency of content Google is indexing.

const PAGE = {
  paper: '#FFFFFF',
  ink: '#1D1F1E',
  mute: '#5C615D',
  brand: '#0E7A55',
  brandDeep: '#0A6346',
};

export function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function clamp(value, max) {
  const text = String(value ?? '');
  return text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`;
}

const money = (value, currency) =>
  value == null ? 'not stated' : `${escapeHtml(currency ?? '')} ${Number(value).toLocaleString('en-US')}`.trim();

const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;

/** Absolute URL for a path, on the configured public origin. */
export function absolute(siteUrl, path) {
  return `${siteUrl.replace(/\/+$/, '')}${path}`;
}

/** Every indexable page the snapshot implies, as `{ url, fileName, noindex }`. */
export function inventoryPages(inventory, siteUrl) {
  if (!inventory) return [];
  const noindex = Boolean(inventory.demo);
  const pages = [];
  if (inventory.cities.length) {
    pages.push({
      url: '/buy/',
      fileName: 'buy/index.html',
      noindex,
      html: renderHubPage(inventory, siteUrl),
    });
  }
  for (const city of inventory.cities) {
    pages.push({
      url: `/buy/${city.slug}/`,
      fileName: `buy/${city.slug}/index.html`,
      noindex,
      html: renderCityPage(city, inventory, siteUrl),
    });
    for (const listing of city.listings) {
      pages.push({
        url: listing.path,
        fileName: listing.path.replace(/^\//, ''),
        noindex,
        html: renderListingPage(listing, city, inventory, siteUrl),
      });
    }
  }
  // A repeated city slug can otherwise make two markets publish to one canonical URL.
  // Fail the build rather than silently overwriting a page or changing an established URL.
  const urls = new Set();
  const fileNames = new Set();
  for (const page of pages) {
    if (urls.has(page.url)) throw new Error(`Duplicate inventory URL: ${page.url}`);
    if (fileNames.has(page.fileName)) throw new Error(`Duplicate inventory output path: ${page.fileName}`);
    urls.add(page.url);
    fileNames.add(page.fileName);
  }
  return pages;
}

function head({ title, description, canonical, siteUrl, noindex, jsonLd }) {
  const robots = noindex ? 'noindex, follow' : 'index, follow';
  // A listing title containing `</script>` would close this element and turn database
  // text into markup, so every '<' in the embedded document becomes an escape sequence.
  const ld = JSON.stringify(jsonLd).replaceAll('<', '\\u003c');
  // A search result shows about 60 characters of title and 160 of description, while the
  // database column holds 500 - so the tag carries what a crawler can display and the
  // page body always carries the whole text. Truncation adds an ellipsis rather than
  // cutting mid-word silently.
  const pageTitle = clamp(title, 75);
  const pageDescription = clamp(description, 200);
  return [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8" />',
    '<meta name="viewport" content="width=device-width, initial-scale=1" />',
    `<title>${escapeHtml(pageTitle)}</title>`,
    `<meta name="description" content="${escapeHtml(pageDescription)}" />`,
    `<meta name="robots" content="${robots}" />`,
    `<link rel="canonical" href="${escapeHtml(canonical)}" />`,
    `<meta name="theme-color" content="${PAGE.paper}" />`,
    '<meta property="og:type" content="website" />',
    '<meta property="og:site_name" content="Teyrano" />',
    `<meta property="og:title" content="${escapeHtml(pageTitle)}" />`,
    `<meta property="og:description" content="${escapeHtml(pageDescription)}" />`,
    `<meta property="og:url" content="${escapeHtml(canonical)}" />`,
    '<meta name="twitter:card" content="summary" />',
    '<meta name="twitter:title" content="' + escapeHtml(pageTitle) + '" />',
    `<meta name="twitter:description" content="${escapeHtml(pageDescription)}" />`,
    `<script type="application/ld+json">${ld}</script>`,
    '</head>',
    `<body style="margin:0;background:${PAGE.paper};color:${PAGE.ink};font-family:'Plus Jakarta Sans',system-ui,-apple-system,'Segoe UI',sans-serif;line-height:1.6">`,
    '<style>',
    `  .wrap{max-width:46rem;margin:0 auto;padding:32px 20px 72px}`,
    `  h1{font-family:'Plus Jakarta Sans',system-ui,-apple-system,'Segoe UI',sans-serif;font-weight:800;font-size:34px;letter-spacing:-.025em;margin:0 0 6px}`,
    `  h2{font-size:17px;margin:34px 0 8px}`,
    `  p,l,li{font-size:15px;margin:0 0 12px}`,
    `  .mute{color:${PAGE.mute}}`,
    `  a{color:${PAGE.brandDeep};text-decoration:underline}`,
    `  table{border-collapse:collapse;width:100%;font-size:14px}`,
    `  th,td{text-align:left;padding:8px 10px;border-bottom:1px solid #D4D0C7;vertical-align:top}`,
    `  .yes{color:${PAGE.brand};font-weight:700}`,
    `  .no{color:${PAGE.mute}}`,
    `  .card{border:1px solid #D4D0C7;border-radius:10px;padding:16px 18px;margin:0 0 14px}`,
    `  .notice{border-left:3px solid ${PAGE.brand};padding:10px 14px;margin:0 0 22px;background:#EFEDE8;font-size:14px}`,
    '</style>',
    '<div class="wrap">',
  ].join('\n');
}

const FOOTER = [
  '</div>',
  `<footer style="border-top:1px solid #D4D0C7;padding:22px 20px;font-size:13px;color:${PAGE.mute}">`,
  '<div class="wrap" style="padding:0">',
  'Teyrano records which registry checks were run on a home, by whom, from which source and on what date.',
  'It does not decide, hold funds or broker the sale: escrow and legal review stay with the licensed partners named on the listing.',
  '<a href="/buy/">All markets</a> · <a href="/app.html">Sign in</a> · <a href="/#trust">How the checks work</a>',
  '</div>',
  '</footer>',
  '</body>',
  '</html>',
  '',
].join('\n');

function demoNotice(inventory) {
  if (!inventory.demo) return '';
  return (
    `<div class="notice"><b>Sample inventory.</b> This page was generated from the development ` +
    `database (<code>${escapeHtml(inventory.database)}</code>), not a live listing feed. It is marked ` +
    `<code>noindex</code> so a search engine never lists a sample home as a real one.</div>`
  );
}

/** The seven-check table - the page's whole reason to exist. */
function checkTable(city) {
  const rows = city.listings.flatMap((listing) => listing.checks);
  const lines = [];
  for (const key of ['check_1', 'check_2', 'check_3', 'check_4', 'check_5', 'check_6', 'check_7']) {
    const label = key.replace('check_', 'Registry check ');
    const filed = rows.filter((check) => check.key === key && check.filed);
    const passed = filed.filter((check) => check.passed);
    lines.push(
      `<tr><td>${escapeHtml(label)}</td><td>${filed.length} of ${city.homes}</td>` +
        `<td class="${passed.length ? 'yes' : 'no'}">${passed.length}</td><td class="mute">${escapeHtml(
          [...new Set(filed.map((check) => check.source).filter(Boolean))].join(', ') || 'no source recorded'
        )}</td></tr>`
    );
  }
  return [
    '<table><thead><tr><th>Check</th><th>Homes with a filed result</th><th>Of which passed</th><th>Source recorded</th></tr></thead><tbody>',
    ...lines,
    '</tbody></table>',
  ].join('\n');
}

function priceLines(city) {
  if (!city.price_range.length) return '<p class="mute">No asking price is recorded yet.</p>';
  return `<p>${city.price_range
    .map(
      (band) =>
        `${escapeHtml(band.currency)} ${Number(band.min).toLocaleString('en-US')} to ${Number(band.max).toLocaleString('en-US')}`
    )
    .join(' · ')}<span class="mute"> — asking prices as listed, each in the currency the seller set. They are not converted or averaged, and they are not a market index.</span></p>`;
}

function bedroomLine(city) {
  const keys = Object.keys(city.bedrooms).sort((a, b) => (a === 'not stated' ? 1 : b === 'not stated' ? -1 : a - b));
  if (!keys.length) return '';
  return `<p class="mute">${keys
    .map((key) => `${city.bedrooms[key]} × ${key === 'not stated' ? 'bedrooms not stated' : `${key} bedroom`}`)
    .join(', ')}.</p>`;
}

/** The hub the breadcrumb and the homepage can link to, so `/buy/` is a real file. */
export function renderHubPage(inventory, siteUrl) {
  const canonical = absolute(siteUrl, '/buy/');
  const homes = inventory.cities.reduce((total, city) => total + city.homes, 0);
  const withResult = inventory.cities.reduce((total, city) => total + (city.with_result ?? city.with_evidence), 0);
  const checksPassed = inventory.cities.reduce((total, city) => total + city.checks_passed, 0);
  const checksPossible = inventory.cities.reduce((total, city) => total + city.checks_possible, 0);
  const sources = [...new Set(inventory.cities.flatMap((city) => city.sources))];
  const latest = inventory.cities
    .map((city) => city.latest_verified_on)
    .filter(Boolean)
    .sort()
    .pop();
  const description =
    `${inventory.cities.length} ${inventory.cities.length === 1 ? 'market' : 'markets'} with active listings on ` +
    `Teyrano: ${inventory.cities.map((city) => city.city).join(', ')}. Each page lists the homes and which registry ` +
    'checks have been recorded, with the source and date behind each.';
  return [
    head({
      title: `Markets: ${inventory.cities.length} ${inventory.cities.length === 1 ? 'city' : 'cities'} with homes on Teyrano`,
      description,
      canonical,
      siteUrl,
      noindex: inventory.demo,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: 'Teyrano markets',
        url: canonical,
        numberOfItems: inventory.cities.length,
        itemListElement: inventory.cities.map((city, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          url: absolute(siteUrl, `/buy/${city.slug}/`),
          name: city.city,
        })),
      },
    }),
    demoNotice(inventory),
    `<p class="mute"><a href="/">Teyrano</a> / Buy</p>`,
    '<h1>Markets with homes on Teyrano</h1>',
    `<p class="mute">${plural(homes, 'active listing', 'active listings')} across ` +
      `${plural(inventory.cities.length, 'market', 'markets')}, read from the same database the app serves.</p>`,
    '<table><thead><tr><th>City</th><th>Homes</th><th>Results filed</th><th>Of which passed</th></tr></thead><tbody>',
    ...inventory.cities.map(
      (city) =>
        `<tr><td><a href="${absolute(siteUrl, `/buy/${city.slug}/`)}">${escapeHtml(city.city)}</a></td>` +
        `<td>${city.homes}</td><td class="mute">${city.checks_filed ?? city.checks_passed} of ${city.checks_possible}</td>` +
        `<td class="mute">${city.checks_passed} of ${city.checks_possible}</td></tr>`
    ),
    '</tbody></table>',
    '<p class="mute">A market appears here only when at least one listing is active. "Results filed" counts the registry '
      + 'checks a reviewer recorded against a source, and "of which passed" the ones that came out in the buyer\'s favour '
      + '- the gap to the total is what has not been verified.</p>',
    '<h2>Each market, in numbers</h2>',
    '<ul>',
    ...inventory.cities.map((city) => `<li>${citySummary(city, siteUrl)}</li>`),
    '</ul>',
    '<h2>How a check ends up on this page</h2>',
    '<p class="mute">A reviewer runs one of the seven registry checks against a source - a land department record, a '
      + 'regulator permit register, a bank or society document - and files the result on the property it was run on, with '
      + 'the reference, their name and the date. Only a filed result is counted here. '
      + `${withResult ? `${plural(withResult, 'home', 'homes')} of ${homes} carry at least one filed result` : `No result has been filed for any of the ${homes} ${plural(homes, 'home', 'homes')} yet`}; ${checksPassed} of ${checksPossible} possible results passed. ` +
      `${sources.length ? `Sources named across these markets: ${sources.map((source) => escapeHtml(source)).join(', ')}.` : 'No source is named yet.'}` +
      `${latest ? ` The most recent stamp is dated ${escapeHtml(latest)}.` : ''}</p>`,
    '<h2>What this list is not</h2>',
    '<p class="mute">It is not a market index and not a valuation. No page here shows a rental yield, an ROI or a ' +
      'price-appreciation figure, because none is computed from this data. Asking prices are the numbers sellers set, ' +
      'shown in the currency they set them in - never converted, never averaged, and never compared across a currency ' +
      'line. Teyrano records and publishes the verification file; it does not hold funds, decide title or broker the ' +
      'sale, which stay with the licensed parties named on each listing.</p>',
    `<p><a href="/app.html">Sign in</a> <span class="mute">to work the evidence file itself - the desk, the ledger and ` +
      'the reviewer notes behind every number above.</span></p>',
    FOOTER,
  ].join('\n');
}

/** One market, summarised from its own snapshot fields. */
function citySummary(city, siteUrl) {
  const bands = city.price_range
    .map((band) => {
      const min = Number(band.min).toLocaleString('en-US');
      const max = Number(band.max).toLocaleString('en-US');
      return `${escapeHtml(band.currency)} ${min}${band.max !== band.min ? ` to ${max}` : ''}`;
    })
    .join(', ');
  const filed = city.checks_filed ?? city.checks_passed;
  return (
    `<a href="${absolute(siteUrl, `/buy/${city.slug}/`)}">${escapeHtml(city.city)}</a>` +
    `${city.country_code ? `, ${escapeHtml(city.country_code)}` : ''} - ` +
    `${plural(city.homes, 'active listing', 'active listings')}, ` +
    `${filed} of ${city.checks_possible} check results filed, ${city.checks_passed} passed` +
    `${city.with_result ? `, ${plural(city.with_result, 'home', 'homes')} with a result on file` : ', no home with a filed result yet'}; ` +
    `asking ${bands || 'no price recorded'} in the currency the seller set` +
    `${city.fully_verified ? `, of which ${plural(city.fully_verified, 'home', 'homes')} passed all seven` : ', none with all seven passed'}.` +
    `${city.latest_verified_on ? ` Last stamped ${escapeHtml(city.latest_verified_on)}.` : ''}`
  );
}

export function renderCityPage(city, inventory, siteUrl) {
  const canonical = absolute(siteUrl, `/buy/${city.slug}/`);
  const evidence = city.with_evidence;
  const filed = city.checks_filed ?? city.checks_passed;
  const withResult = city.with_result ?? city.with_evidence;
  const description =
    `${city.homes} ${city.homes === 1 ? 'home' : 'homes'} for sale in ${city.city}` +
    `${city.country_code ? `, ${city.country_code}` : ''} on Teyrano. ${filed} of ${city.checks_possible} registry-check `
    + `results are filed - ${evidence} ${evidence === 1 ? 'home has' : 'homes have'} one that passed - each with its source and date.`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `Homes in ${city.city}`,
    url: canonical,
    numberOfItems: city.homes,
    itemListElement: city.listings.map((listing, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      url: absolute(siteUrl, listing.path),
      name: listing.title,
    })),
  };

  return [
    head({
      title: `${city.city}: ${plural(city.homes, 'home', 'homes')} and what has been checked`,
      description,
      canonical,
      siteUrl,
      noindex: inventory.demo,
      jsonLd,
    }),
    demoNotice(inventory),
    `<p class="mute"><a href="/">Teyrano</a> / <a href="/buy/">Buy</a> / ${escapeHtml(city.city)}</p>`,
    `<h1>${escapeHtml(city.city)}</h1>`,
    `<p class="mute">${plural(city.homes, 'active listing', 'active listings')}` +
      `${city.country_code ? ` · ${escapeHtml(city.country_code)}` : ''} · ` +
      `${filed} of ${city.checks_possible} possible check results filed, ${city.checks_passed} passed</p>`,
    `<p>${
      !filed
        ? `No registry check has been recorded for any of these ${plural(city.homes, 'home', 'homes')} yet - every one `
          + 'of them is <b>not checked yet</b> on all seven. The listings are published and the evidence file for each is '
          + 'empty until a reviewer runs a check and stamps it. Nothing here claims a title, an encumbrance position or a '
          + 'tax status that no source supports.'
        : `<b>${plural(withResult, 'home', 'homes')} of ${city.homes}</b> ${withResult === 1 ? 'has' : 'have'} at least one result filed by a reviewer, `
          + `with the source, the reference and the date it was run; <b>${plural(city.checks_passed, 'result', 'results')}</b> `
          + `of the ${filed} filed ${filed === 1 ? 'passes' : 'pass'} the check. ` +
          (withResult < city.homes
            ? 'The rest are listed as <b>not checked yet</b> - that is the state of the file, not a judgement about the home.'
            : 'Every home on this page has at least one filed result.')
    }</p>`,
    '<h2>The seven checks, counted honestly</h2>',
    checkTable(city),
    `<p class="mute">A result is counted only when a reviewer recorded it against a source, and it belongs to the ` +
      `property it was run on. A check that was run and came back negative is shown as filed but not passed - it is not ` +
      `counted as verification. ${city.fully_verified ? `<b>${plural(city.fully_verified, 'home', 'homes')}</b> ` +
      'in this city has all seven passed.' : 'No home in this city has all seven passed.'} ` +
      `${city.sources.length ? `Sources named on this page: ${city.sources.map((source) => escapeHtml(source)).join(', ')}.` : 'No source is named yet.'}` +
      `${city.latest_verified_on ? ` Last recorded on ${escapeHtml(city.latest_verified_on)}.` : ''}</p>`,
    '<h2>Asking prices</h2>',
    priceLines(city),
    bedroomLine(city),
    '<h2>The homes</h2>',
    ...city.listings.map(
      (listing) =>
        `<div class="card"><b><a href="${absolute(siteUrl, listing.path)}">${escapeHtml(listing.title)}</a></b>` +
        `<div class="mute">${filedCount(listing)} of ${listing.checks_total} checks filed` +
        `${filedCount(listing) !== listing.checks_passed ? `, ${listing.checks_passed} passed` : ''} · ` +
        `${money(listing.price, listing.currency)}${listing.bedrooms != null ? ` · ${listing.bedrooms} bedroom` : ''}` +
        `${listing.carpet_area_sqft ? ` · ${Number(listing.carpet_area_sqft).toLocaleString('en-US')} sq ft carpet` : ''}` +
        ` · listed ${escapeHtml(listing.listed_on ?? 'date not stated')}</div></div>`
    ),
    '<h2>What this page is not</h2>',
    `<p class="mute">It is a list of what Teyrano currently holds for ${escapeHtml(city.city)} and of what has been ` +
      'verified against a source. It is not a valuation, not a price index and not legal advice: no appreciation, rental ' +
      'yield or ROI figure is shown because none is computed from anything here. A listing stays public whether or not the ' +
      'checks have run, and the count above tells you which is which.</p>',
    `<p><a href="/map.html">See the live market map</a> ` +
      '<span class="mute">(needs JavaScript; the crawler does not, which is why this page exists.)</span></p>',
    FOOTER,
  ].join('\n');
}

/** How many of a home's seven badges have any filed result on them. */
function filedCount(listing) {
  return listing.checks_filed ?? listing.checks.filter((check) => check.filed).length;
}

export function renderListingPage(listing, city, inventory, siteUrl) {
  const canonical = absolute(siteUrl, listing.path);
  // Three states, not two: a check that was run and came back negative is a fact a
  // buyer is owed, and calling it "not checked yet" would hide it behind an absence.
  const filed = listing.checks.filter((check) => check.filed);
  const passed = filed.filter((check) => check.passed);
  const failed = filed.filter((check) => !check.passed);
  const unrun = listing.checks.filter((check) => !check.filed);
  const description =
    `${listing.title} in ${city.city}: ${money(listing.price, listing.currency)}. ` +
    `${filed.length} of ${listing.checks_total} registry checks filed against a source, ${passed.length} passed` +
    `${passed.length ? ` (${passed.map((check) => check.label).join(', ').toLowerCase()})` : ''}.`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Offer',
    name: listing.title,
    url: canonical,
    price: listing.price,
    priceCurrency: listing.currency,
    itemOffered: {
      '@type': 'Residence',
      name: listing.title,
      numberOfRooms: listing.bedrooms ?? undefined,
      floorSize: listing.carpet_area_sqft
        ? { '@type': 'QuantitativeValue', value: listing.carpet_area_sqft, unitCode: 'FTK' }
        : undefined,
      address: { '@type': 'PostalAddress', addressLocality: city.city, addressCountry: city.country_code ?? undefined },
    },
  };

  // Three visual states, not two: a failed check is a warning colour, an unrun one is
  // neutral. Painting both red would read as "this home failed seven checks".
  const badge = (check) =>
    `<tr><td class="${check.passed ? 'yes' : check.filed ? 'no' : 'mute'}">${escapeHtml(check.label)}</td>` +
    `<td>${check.passed ? 'Recorded - passed' : check.filed ? 'Recorded - did not pass' : 'Not checked yet'}</td>` +
    `<td class="mute">${escapeHtml(check.source ?? '—')}</td>` +
    `<td class="mute">${escapeHtml(check.reference ?? '—')}</td>` +
    `<td class="mute">${escapeHtml(check.verified_on ?? '—')}</td></tr>`;

  return [
    head({
      title: `${listing.title} — ${city.city}: ${filed.length} of ${listing.checks_total} checks filed`,
      description,
      canonical,
      siteUrl,
      noindex: inventory.demo,
      jsonLd,
    }),
    demoNotice(inventory),
    `<p class="mute"><a href="/">Teyrano</a> / <a href="/buy/${city.slug}/">${escapeHtml(city.city)}</a> / ${escapeHtml(listing.title)}</p>`,
    `<h1>${escapeHtml(listing.title)}</h1>`,
    `<p class="mute">${escapeHtml(city.city)}${city.country_code ? `, ${escapeHtml(city.country_code)}` : ''} · ` +
      `${money(listing.price, listing.currency)}${listing.is_negotiable ? ', negotiable' : ''}` +
      `${listing.price_per_sqft ? ` · ${money(listing.price_per_sqft, listing.currency)} per sq ft` : ''}` +
      `${listing.property_type ? ` · ${escapeHtml(listing.property_type)}` : ''}` +
      `${listing.bedrooms != null ? ` · ${listing.bedrooms} bedroom` : ''}` +
      `${listing.bathrooms != null ? ` · ${listing.bathrooms} bath` : ''}` +
      `${listing.carpet_area_sqft ? ` · ${Number(listing.carpet_area_sqft).toLocaleString('en-US')} sq ft carpet` : ''}` +
      ` · listed ${escapeHtml(listing.listed_on ?? 'date not stated')}</p>`,
    `<p>${passed.length ? `A reviewer filed <b>${plural(passed.length, 'result', 'results')}</b> that `
        + `${passed.length === 1 ? 'passes' : 'pass'} the check, each with the source, the reference and the date. ` : ''}` +
      `${failed.length ? `<b>${plural(failed.length, 'check', 'checks')}</b> `
        + `${failed.length === 1 ? 'was' : 'were'} run and did not pass; the table names the source `
        + `${failed.length === 1 ? 'it was' : 'they were'} checked against. ` : ''}` +
      `${unrun.length ? `<b>${plural(unrun.length, 'check', 'checks')}</b> `
        + `${unrun.length === 1 ? 'has' : 'have'} not been run on this home, or were run and nothing was filed. ` : 'All seven have a filed result.'}` +
      'The table is the file: every row is either a recorded result with its source, or it is not.</p>',
    '<h2>Verification file</h2>',
    '<table><thead><tr><th>Check</th><th>Status</th><th>Source</th><th>Reference</th><th>Date</th></tr></thead><tbody>',
    ...listing.checks.map(badge),
    '</tbody></table>',
    listing.rera_id
      ? `<p class="mute">Reg permit on file: <b>${escapeHtml(listing.rera_id)}</b>. ` +
        `${listing.oc_cc_status ? `Occupancy/completion status as recorded by the seller: ${escapeHtml(listing.oc_cc_status)}.` : 'No occupancy or completion certificate status is recorded.'}</p>`
      : '<p class="mute">No regulatory permit number is recorded for this home.</p>',
    '<h2>What this page does not say</h2>',
    `<p class="mute">It does not give an address, a plot location or the owner's identity, and it shows no ROI, rental `
      + 'yield or price-appreciation figure, because Teyrano does not compute one from this data. The asking price is '
      + 'what the seller set. Title, encumbrance, tax and dues positions are only stated where the table above shows a '
      + 'recorded source.</p>',
    `<p><a href="/map.html">See the market map</a> · <a href="/buy/${city.slug}/">More homes in ${escapeHtml(city.city)}</a></p>`,
    FOOTER,
  ].join('\n');
}
