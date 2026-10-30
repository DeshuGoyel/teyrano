#!/usr/bin/env python3
"""
Teyrano — legal listing import with Firecrawl (v2 API)
====================================================

What this does
  1. `site`   : imports listings from a website the agent OWNS (or has written
                permission for). Maps the site, finds listing pages, extracts
                structured data with Firecrawl JSON mode, and writes Teyrano-ready JSON.
  2. `public` : extracts facts from a public / government page you are allowed to
                use (e.g. a RERA project page, a council planning page) for the
                Property File "checks".

What this deliberately does NOT do
  - It will not run on portals whose terms forbid scraping (Zillow, Bayut,
    Property Finder, 99acres, Rightmove, ...). They are on a hard blocklist.
  - It never ignores robots.txt (Firecrawl respects it by default).
  - It requires an explicit --i-own-this-site / --permission flag and records
    that consent in the output, so every imported listing has a provenance trail.

Usage
  export FIRECRAWL_API_KEY=fc-...
  python3 firecrawl_import.py site https://www.harbourrealty.ae --i-own-this-site \
          --agent-id layla --country AE --currency AED --limit 40 -o listings.json
  python3 firecrawl_import.py public https://rera.example.gov/project/123 --permission public-record

Cost (Firecrawl pricing, Oct 2026): map = 1 credit/call, scrape with JSON = 5 credits/page.
A 40-listing site import is roughly 1 + 40*5 = ~201 credits (Standard plan: 100k credits / $99).
"""
import argparse, datetime as dt, json, os, re, sys, time
from urllib.parse import urlparse

try:
    import requests
except ImportError:
    sys.exit("pip install requests")

API = "https://api.firecrawl.dev/v2"
BLOCKLIST = {
    "zillow.com", "redfin.com", "realtor.com", "trulia.com", "rightmove.co.uk", "zoopla.co.uk",
    "onthemarket.com", "bayut.com", "propertyfinder.ae", "dubizzle.com", "99acres.com",
    "magicbricks.com", "housing.com", "nobroker.in", "propertyguru.com.sg", "realestate.com.au",
    "domain.com.au", "idealista.com", "immobilienscout24.de", "airbnb.com", "compass.com",
}
LISTING_HINTS = re.compile(r"/(property|properties|listing|listings|for-sale|for-rent|buy|rent|homes?|unit|project)s?/[^/?#]+", re.I)

LISTING_SCHEMA = {
    "type": "object",
    "properties": {
        "title":        {"type": "string", "description": "Listing headline. Return null if not found."},
        "purpose":      {"type": "string", "enum": ["sale", "rent", "commercial", "land"], "description": "What the property is offered for."},
        "property_type":{"type": "string", "description": "Apartment, House, Villa, Office, Retail, Plot, etc."},
        "price":        {"type": "number", "description": "Asking price or monthly rent as a plain number, no currency symbols. Return null if not shown."},
        "currency":     {"type": "string", "description": "ISO currency code if stated (AED, INR, GBP, USD...). Return null if not shown."},
        "bedrooms":     {"type": "number", "description": "Number of bedrooms. 0 for studios/commercial. Return null if not shown."},
        "bathrooms":    {"type": "number"},
        "size_sqft":    {"type": "number", "description": "Size in square feet. Convert from sq m if needed (x10.764). Return null if not shown."},
        "address":      {"type": "string", "description": "Area, community, building and city as written on the page."},
        "permit_or_reference": {"type": "string", "description": "Regulatory permit / RERA / DLD / reference number if shown. Return null if not found."},
        "features":     {"type": "array", "items": {"type": "string"}, "description": "Short amenity phrases, e.g. 'sea view', 'covered parking'."},
        "photos":       {"type": "array", "items": {"type": "string"}, "description": "Absolute image URLs of the property photos."},
        "description":  {"type": "string"},
    },
    "required": ["title"],
}

PUBLIC_SCHEMA = {
    "type": "object",
    "properties": {
        "record_type":   {"type": "string", "description": "e.g. RERA project registration, planning permission, title summary."},
        "registration_number": {"type": "string"},
        "issuer":        {"type": "string", "description": "Authority that publishes this record."},
        "status":        {"type": "string", "description": "Registered / approved / lapsed / under construction etc."},
        "dates":         {"type": "array", "items": {"type": "string"}, "description": "Important dates with labels, e.g. 'Completion: 2027-12-31'."},
        "promoter_or_owner": {"type": "string"},
        "notes":         {"type": "string", "description": "Any complaints, litigation or conditions mentioned. Return null if none."},
    },
}


def domain(url):
    d = urlparse(url).netloc.lower()
    return d[4:] if d.startswith("www.") else d


def guard(url):
    d = domain(url)
    if any(d == b or d.endswith("." + b) for b in BLOCKLIST):
        sys.exit(f"✋ {d} is a portal whose terms prohibit scraping. Use a licensed feed or partnership instead.")


def call(path, payload, key, retries=3):
    for attempt in range(retries):
        r = requests.post(f"{API}/{path}", json=payload, timeout=180,
                          headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"})
        if r.status_code == 429:
            time.sleep(2 ** attempt * 5); continue
        if r.status_code == 402:
            sys.exit("Firecrawl credits exhausted (402). Upgrade plan or enable pay-as-you-go.")
        r.raise_for_status()
        return r.json()
    sys.exit("Rate limited by Firecrawl repeatedly — try again later.")


def to_foyer(raw, url, args, consent):
    """Normalise one extracted listing into the Teyrano listing shape."""
    purpose = (raw.get("purpose") or "sale").lower()
    return {
        "source": {"type": "agent_website", "url": url, "imported_at": dt.datetime.utcnow().isoformat() + "Z",
                   "consent": consent, "tool": "firecrawl-v2"},
        "agent_id": args.agent_id,
        "mode": "rent" if purpose == "rent" else "buy",
        "purpose": purpose,
        "title": raw.get("title"),
        "type": raw.get("property_type") or "Apartment",
        "price": raw.get("price"),
        "currency": raw.get("currency") or args.currency,
        "country": args.country,
        "beds": raw.get("bedrooms") or 0,
        "baths": raw.get("bathrooms") or 0,
        "sqft": raw.get("size_sqft"),
        "address": raw.get("address"),
        "permit": raw.get("permit_or_reference"),
        "tags": (raw.get("features") or [])[:6],
        "photos": raw.get("photos") or [],
        "description": raw.get("description"),
        # Every imported claim starts unverified — Teyrano's checks raise it later.
        "checks_done": 0,
        "status": "draft_needs_review" if not raw.get("price") else "ready_for_agent_review",
    }


def cmd_site(args, key):
    guard(args.url)
    if not args.i_own_this_site:
        sys.exit("Refusing to run: pass --i-own-this-site to confirm you own this website or have written permission.")
    consent = {"basis": "site_owner_confirmed", "confirmed_by": args.agent_id, "at": dt.datetime.utcnow().isoformat() + "Z"}

    print(f"→ Mapping {args.url} …")
    m = call("map", {"url": args.url, "limit": 500, "sitemap": "include"}, key)
    links = [l["url"] if isinstance(l, dict) else l for l in m.get("links", [])]
    cand = [u for u in links if domain(u) == domain(args.url) and LISTING_HINTS.search(urlparse(u).path)]
    cand = list(dict.fromkeys(cand))[: args.limit]
    print(f"  {len(links)} pages found · {len(cand)} look like listings (cap {args.limit})")

    out, seen = [], set()
    for i, u in enumerate(cand, 1):
        try:
            res = call("scrape", {"url": u, "onlyMainContent": True, "checkPromptInjection": True,
                                  "formats": [{"type": "json", "schema": LISTING_SCHEMA,
                                               "prompt": "Extract this single property listing. Do not guess missing values."}]}, key)
            raw = (res.get("data") or {}).get("json") or {}
        except requests.HTTPError as e:
            print(f"  [{i}/{len(cand)}] skip {u} ({e})"); continue
        if not raw.get("title"):
            print(f"  [{i}/{len(cand)}] not a listing: {u}"); continue
        fp = (str(raw.get("address", "")).lower(), raw.get("price"), raw.get("bedrooms"))
        if fp in seen:
            print(f"  [{i}/{len(cand)}] duplicate: {raw['title']}"); continue
        seen.add(fp)
        out.append(to_foyer(raw, u, args, consent))
        print(f"  [{i}/{len(cand)}] ✓ {raw['title']} — {raw.get('price')} {raw.get('currency') or args.currency}")

    json.dump({"generated_at": dt.datetime.utcnow().isoformat() + "Z", "site": args.url, "count": len(out), "listings": out},
              open(args.output, "w"), indent=2, ensure_ascii=False)
    print(f"\n✓ {len(out)} listings written to {args.output}. They import into Teyrano Pro as drafts with 0/7 checks.")


def cmd_public(args, key):
    guard(args.url)
    if not args.permission:
        sys.exit("Pass --permission public-record|licensed|owner-consent to record why you may use this page.")
    res = call("scrape", {"url": args.url, "onlyMainContent": True, "checkPromptInjection": True,
                          "formats": [{"type": "json", "schema": PUBLIC_SCHEMA}]}, key)
    data = (res.get("data") or {}).get("json") or {}
    record = {"source_url": args.url, "retrieved_at": dt.datetime.utcnow().isoformat() + "Z",
              "permission": args.permission, "extracted": data,
              "evidence_level": "source_cross_checked_pending_review"}
    json.dump(record, open(args.output, "w"), indent=2, ensure_ascii=False)
    print(json.dumps(record, indent=2, ensure_ascii=False))


def main():
    p = argparse.ArgumentParser(description="Teyrano legal import via Firecrawl")
    sub = p.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("site", help="Import listings from an agent's own website")
    s.add_argument("url"); s.add_argument("--i-own-this-site", action="store_true")
    s.add_argument("--agent-id", required=True); s.add_argument("--country", default="AE")
    s.add_argument("--currency", default="AED"); s.add_argument("--limit", type=int, default=40)
    s.add_argument("-o", "--output", default="listings.json")
    q = sub.add_parser("public", help="Extract a public/government record for the Property File")
    q.add_argument("url"); q.add_argument("--permission", choices=["public-record", "licensed", "owner-consent"])
    q.add_argument("-o", "--output", default="record.json")
    args = p.parse_args()
    key = os.environ.get("FIRECRAWL_API_KEY")
    if not key:
        sys.exit("Set FIRECRAWL_API_KEY (get one at firecrawl.dev).")
    {"site": cmd_site, "public": cmd_public}[args.cmd](args, key)


if __name__ == "__main__":
    main()
