"""Teyrano SEO audit - the executable half of A6 in the K3 review.

A page can look finished in a browser and still be invisible to a crawler: no
description, no canonical, a share card that points at nothing, or a body that only
exists after JavaScript runs. This measures the head of every page that ships.

    python frontend/scripts/seo_audit.py
Exit code 1 if any hard rule fails, so it can gate a commit.

What it cannot check from source: that robots.txt and sitemap.xml are actually served
with the right URLs. Those are asserted in `frontend/e2e/seo.spec.ts` against the built
bundle, and `audit_dist()` below compares the built pages against the sitemap that
shipped with them - the prerendered market pages only exist in `dist/`.
"""
import json
import os
import re
import sys

# Windows consoles default to cp1252, which cannot encode the punctuation used below.
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
SITE_URL = "https://teyrano.com"

# Pages that exist but must never be indexed, so a description and canonical are not
# the point of them. browse.html joins them: the buyer app is a design preview built
# from sample data, so nothing behind it may be crawled as a real catalogue.
NOINDEX_ALLOWED = {"app.html", "404.html", "browse.html"}

TITLE_MIN, TITLE_MAX = 15, 75
DESC_MIN, DESC_MAX = 50, 200
THIN_BODY_WORDS = 200


def pages():
    """Every HTML file that ships, with its public URL path."""
    found = []
    for name in sorted(os.listdir(ROOT)):
        if name.endswith(".html"):
            found.append((name, os.path.join(ROOT, name)))
    pub = os.path.join(ROOT, "public")
    for dirpath, _dirs, names in os.walk(pub):
        for name in sorted(names):
            if name.endswith(".html"):
                path = os.path.join(dirpath, name)
                rel = os.path.relpath(path, pub).replace("\\", "/")
                found.append((rel, path))
    return sorted(found, key=lambda item: item[0])


def url_path(name):
    return "/" if name == "index.html" else "/" + name


def meta(html, pattern):
    m = re.search(pattern, html, re.I | re.S)
    return m.group(1).strip() if m else None


def static_words(html):
    """Words a crawler sees before running any script."""
    body = html.split("<body", 1)[-1]
    body = re.sub(r"<(script|style)\b.*?</\1>", " ", body, flags=re.S | re.I)
    body = re.sub(r"<[^>]+>", " ", body)
    return len(re.findall(r"[A-Za-z][A-Za-z'-]+", body))


def audit_page(name, path, seen_descriptions):
    html = open(path, encoding="utf-8").read()
    fails, warns = [], []
    url = url_path(name)
    canonical_url = SITE_URL + ("/" if url == "/" else url)

    if not re.search(r"<html[^>]+lang=", html, re.I):
        fails.append('<html> has no lang attribute')

    titles = re.findall(r"<title>(.*?)</title>", html, re.I | re.S)
    if len(titles) != 1:
        fails.append(f"expected exactly one <title>, found {len(titles)}")
    else:
        title = titles[0].strip()
        if not TITLE_MIN <= len(title) <= TITLE_MAX:
            fails.append(f"title is {len(title)} chars (want {TITLE_MIN}-{TITLE_MAX}): {title!r}")

    robots = (meta(html, r'<meta\s+name="robots"\s+content="([^"]*)"') or "").lower()
    noindex = "noindex" in robots
    if noindex and name in NOINDEX_ALLOWED:
        # Not content and not shareable: the only thing that matters is that it says
        # so. A description or a share card here would be busywork.
        return fails, warns

    desc = meta(html, r'<meta\s+name="description"\s+content="([^"]*)"')
    if desc is None:
        fails.append("no meta description")
    else:
        if not DESC_MIN <= len(desc) <= DESC_MAX:
            fails.append(f"description is {len(desc)} chars (want {DESC_MIN}-{DESC_MAX})")
        if desc in seen_descriptions:
            fails.append(f"description duplicated from {seen_descriptions[desc]}")
        else:
            seen_descriptions[desc] = name

    canonical = meta(html, r'<link\s+rel="canonical"\s+href="([^"]*)"')
    if canonical is None:
        fails.append("no canonical link")
    elif canonical != canonical_url:
        fails.append(f"canonical is {canonical!r}, expected {canonical_url!r}")

    for prop in ("og:title", "og:description", "og:url", "og:type"):
        if not re.search(rf'<meta\s+property="{prop}"\s+content="[^"]+"', html, re.I):
            fails.append(f"missing {prop}")
    og_url = meta(html, r'<meta\s+property="og:url"\s+content="([^"]*)"')
    if og_url and canonical and og_url != canonical:
        fails.append(f"og:url {og_url!r} disagrees with canonical {canonical!r}")
    if not re.search(r'<meta\s+name="twitter:card"\s+content="[^"]+"', html, re.I):
        fails.append("missing twitter:card")

    # An og:image that 404s is worse than none, so this is a warning, not a failure -
    # but a page without one is worth knowing about before a launch.
    if not re.search(r'<meta\s+property="og:image"', html, re.I):
        warns.append("no og:image (no share card image)")

    words = static_words(html)
    if words < THIN_BODY_WORDS:
        warns.append(f"only {words} words of static body - content is script-rendered")

    if re.search(r"logo\.png|instagram\.com/teyrano|linkedin\.com/company/teyrano", html, re.I):
        warns.append("references an asset or profile nobody has verified exists")

    return fails, warns


def audit_redirects():
    """No catch-all that answers 200: that is the soft 404 this slice removed."""
    fails, warns = [], []

    redirects = os.path.join(ROOT, "public", "_redirects")
    if not os.path.exists(redirects):
        warns.append("no public/_redirects (fine on a static host, said out loud)")
    else:
        for line in open(redirects, encoding="utf-8"):
            line = line.strip()
            if not line or line.startswith("#"):
                continue
            parts = line.split()
            if len(parts) >= 3 and parts[0] == "/*" and parts[2] == "200":
                fails.append(
                    "public/_redirects catch-all returns 200: every mistyped path serves "
                    "index.html and is indexed as the homepage (soft 404)"
                )

    # Vercel is the documented deployment target, so the same defect counts there.
    vercel = os.path.join(ROOT, "vercel.json")
    if os.path.exists(vercel):
        config = json.load(open(vercel, encoding="utf-8"))
        for rule in config.get("rewrites", []):
            source = str(rule.get("source", ""))
            destination = str(rule.get("destination", ""))
            if destination.rstrip("/").endswith("index.html") and source not in ("/", "/index.html"):
                fails.append(
                    f"vercel.json rewrites {source!r} to index.html: the same soft 404, "
                    "and Vercel is the documented host"
                )

    return fails, warns


def _dist_url_of(rel_path):
    """Public URL for a file inside dist/, mirroring how a host serves directories."""
    if rel_path == "index.html":
        return "/"
    if rel_path.endswith("/index.html"):
        return "/" + rel_path[: -len("index.html")]
    return "/" + rel_path


def _file_for_url(dist, url):
    if url == "/":
        return os.path.join(dist, "index.html")
    if url.endswith("/"):
        return os.path.join(dist, url.strip("/"), "index.html")
    return os.path.join(dist, url.lstrip("/"))


def audit_dist():
    """Compare the built output with the sitemap generated in the same build.

    The inventory pages are prerendered (S23), so they exist only after the build:
    a market dropped from the database must leave the sitemap, a new one must be in
    it, and a `noindex` page must never be listed for crawling. Kept in sync by the
    build itself - this checks that the build did not lie.
    """
    dist = os.path.join(ROOT, "dist")
    if not os.path.isdir(dist):
        return [], ["no dist/ - built-output checks did not run (run `npm run build` first)"]

    sitemap_path = os.path.join(dist, "sitemap.xml")
    if not os.path.exists(sitemap_path):
        return ["dist/sitemap.xml is missing - the seoAssets plugin did not run"], []

    sitemap = open(sitemap_path, encoding="utf-8").read()
    listed = {loc.replace(SITE_URL, "") or "/" for loc in re.findall(r"<loc>(.*?)</loc>", sitemap)}

    fails, warns = [], []
    shipped = {}
    for dirpath, _dirs, names in os.walk(dist):
        for name in sorted(names):
            if not name.endswith(".html"):
                continue
            path = os.path.join(dirpath, name)
            rel = os.path.relpath(path, dist).replace("\\", "/")
            html = open(path, encoding="utf-8").read()
            robots = (meta(html, r'<meta\s+name="robots"\s+content="([^"]*)"') or "").lower()
            shipped[_dist_url_of(rel)] = (rel, "noindex" in robots, html)

    for url, (rel, noindex, html) in sorted(shipped.items()):
        if rel.startswith(("buy/", "homes/")):
            # A prerendered page is content, so "thin" here is a bug, not a design
            # compromise: it means the generator ran with nothing to say. Checked before
            # the noindex skip below, because a sample build exercises the same template
            # and would otherwise hide a generator that produces an empty page.
            words = static_words(html)
            if words < THIN_BODY_WORDS:
                fails.append(f"{rel} has only {words} static words (prerender needs {THIN_BODY_WORDS})")
        if noindex:
            if url in listed:
                fails.append(f"{rel} is noindex but {url} is in dist/sitemap.xml")
            continue
        if url not in listed:
            fails.append(f"{rel} ships as content but {url} is missing from dist/sitemap.xml")

    for url in sorted(listed):
        if not os.path.exists(_file_for_url(dist, url)):
            fails.append(f"sitemap lists {url} but the build produced no file for it")

    return fails, warns


def main():
    all_fails, all_warns = [], []
    seen_descriptions = {}

    for name, path in pages():
        fails, warns = audit_page(name, path, seen_descriptions)
        all_fails += [f"{name}: {msg}" for msg in fails]
        all_warns += [f"{name}: {msg}" for msg in warns]

    fails, warns = audit_redirects()
    all_fails += fails
    all_warns += warns

    fails, warns = audit_dist()
    all_fails += fails
    all_warns += warns

    if all_warns:
        print("### WARNINGS")
        for w in all_warns:
            print("  " + w)
        print()

    if all_fails:
        print("### FAILED")
        for f in all_fails:
            print("  " + f)
        print(f"\n{len(all_fails)} problem(s).")
        return 1

    print(f"### HEAD, CANONICAL, SHARE CARD - clean ({len(pages())} page(s))")
    print(f"{len(all_warns)} warning(s), 0 failures.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
