"""Teyrano design audit — the executable half of .qoder/rules/design-audit.md.

Measures what the eye cannot count: contrast of every text/background hex pair
that actually co-occur on an element, focus-ring suppression, icon-only buttons
with no accessible name, per-view state coverage, whether the inline script of
each shipped HTML page parses at all (`node --check`) — a SyntaxError in it leaves
the public app a banner over an empty #root, and no other gate can see it — and the
copy that would present a rule-based reply as a model answer.

    python frontend/scripts/design_audit.py            # summary
    python frontend/scripts/design_audit.py --all      # include passing views
Exit code 1 if any hard rule fails, so it can gate a commit.
"""
import os
import re
import shutil
import subprocess
import sys
import tempfile

# Windows consoles default to cp437/cp1252, which cannot encode the punctuation in
# the report headers. Reopen stdout as UTF-8 so the script is runnable anywhere.
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

SRC = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src"))
VIEWS = os.path.join(SRC, "components", "views")

# v3 surfaces. The console page and cards are both #FFFFFF; #F7F6F3 is the secondary
# surface (inset strips, table headers, row tints, hovers) that text also sits on, so it
# is the worst-case partner in the contrast math below - a pair that only clears AA on
# white still fails here. It replaces the retired paper value #F6F5F2, at almost the same
# luminance, so the rule kept its teeth when the theme flipped.
SURFACE = "F7F6F3"
WHITE = "FFFFFF"
# Lightest grey allowed for real content. v3 proposed #7A7F7B for muted text; it measures
# 4.08:1 on white and 3.71:1 on #F7F6F3, both under the AA floor below, so the floor stays
# on this value by design and the console's muted token is #5C615D (6.32:1 / 5.48:1).
# Raising this floor to match the spec would weaken the rule, which is the one thing
# task R2 was told not to do.
MUTE_FLOOR = "5F646D"

# Tokens of the retired paper theme. Their presence in a console surface means the v3
# adoption is incomplete, or that a component was written against the old palette.
RETIRED_V2_TOKENS = {
    "instrument serif": "retired display face - v3 headings are Plus Jakarta Sans 800",
    "instrument+serif": "retired display face still being fetched from Google Fonts",
    "#0f5c48": "retired brand green - v3 brand is #0e7a55",
    "#0b4738": "retired brand-deep - v3 hover fill and green text is #0a6346",
    "#f6f5f2": "retired paper page - v3 page is #ffffff",
    "#f1efea": "retired paper surface-2 - v3 is #f7f6f3",
    "#e6e3dc": "retired paper hairline - v3 is #e8e6e1",
    "#15171a": "retired paper ink - v3 is #1d1f1e",
    "#2a2e34": "retired paper ink-2 - v3 is #4a4f4c",
    # NOTE: #5F646D is absent on purpose. The console's muted token moved to #5C615D, but
    # this value is still the mute floor above - a bound the audit enforces - so the docs
    # have to be able to name it. A component using it exactly would be stale, not unsafe.
    "#e3f0eb": "retired brand-soft - v3 is #e5f3ec",
    "#bcdccf": "retired brand border - v3 derived tone is #afd5c6",
    "#fcf2e2": "retired amber-soft - v3 is #fdf2e2",
    "#fbeae7": "retired red-soft - v3 is #fbe9e6",
    "#b4362b": "retired danger red - v3 is #c03a2b",
}

# Tokens from the retired dark skin. Their presence means a theme flip is incomplete.
DARK_RESIDUE = re.compile(
    r"#(?:0E1110|121615|161A19|1A201E|1D2321|22302B|262D2A|34403B|3A4A44"
    r"|16302A|EEF1EF|7FE0BF|A9F0D8|3FBF94|2AA37F|6E737B|8B9099|9AA0A8)",
    re.I,
)
TEXT_RE = re.compile(r"(?<!hover:)text-\[#([0-9A-Fa-f]{6})\](?:/(\d{1,2}))?")
BG_RE = re.compile(r"(?<!hover:)bg-\[#([0-9A-Fa-f]{6})\](?:/(\d{1,2}))?")
SIZE_RE = re.compile(r"text-\[(\d+)px\]")
NAMED = {"text-3xl": 30, "text-2xl": 24, "text-xl": 20, "text-lg": 18,
         "text-base": 16, "text-sm": 14, "text-xs": 12}
# An icon-only button: its children are one icon element and nothing else, so the
# accessible name has to come from an attribute. This cannot be one regex - a JSX
# attribute routinely contains "=>" (onClick={() => ...}), and any [^>] scan stops at
# the first ">" of that arrow. The pattern this replaces silently matched almost
# nothing for exactly that reason: the section printed "clean" while seven unnamed
# controls shipped, including the hamburger that is the only route to nine views on a
# phone. A body holding a {expression} is left alone, because text rendered from data
# cannot be judged from the source.
BUTTON_OPEN = re.compile(r"<button\b")
ACCESSIBLE_NAME = re.compile(r"\b(aria-label|aria-labelledby|title)\s*=", re.I)
ICON_ONLY_BODY = re.compile(r"^\s*<[A-Z]\w*(?:\s+[\w:.-]+=\"[^\"]*\")*\s*/>\s*$", re.S)


def tag_end(text, start):
    """Index just past the '>' that closes the tag opening at `start`.

    Tracks {...} depth so the '>' inside an arrow function in an attribute does not
    end the tag early.
    """
    depth, i = 0, start
    while i < len(text):
        c = text[i]
        if c == "{":
            depth += 1
        elif c == "}":
            depth -= 1
        elif c == ">" and depth == 0:
            return i + 1
        i += 1
    return -1


def icon_only_buttons(text):
    """Character offsets of `<button>`s that are one icon with no accessible name."""
    for m in BUTTON_OPEN.finditer(text):
        end = tag_end(text, m.start())
        if end < 0:
            continue
        close = text.find("</button>", end)
        if close < 0 or "<button" in text[end:close]:
            continue
        body = text[end:close]
        # An {expr} child can render text; skip rather than guess.
        if "{" in body or not ICON_ONLY_BODY.match(body):
            continue
        if not ACCESSIBLE_NAME.search(text[m.start():end]):
            yield m.start()


def lum(hexs):
    vals = []
    for i in (0, 2, 4):
        c = int(hexs[i:i + 2], 16) / 255
        vals.append(c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4)
    return 0.2126 * vals[0] + 0.7152 * vals[1] + 0.0722 * vals[2]


def ratio(a, b):
    la, lb = lum(a), lum(b)
    return (max(la, lb) + 0.05) / (min(la, lb) + 0.05)


def composite(fg, alpha, bg):
    out = []
    for i in (0, 2, 4):
        f, b = int(fg[i:i + 2], 16), int(bg[i:i + 2], 16)
        out.append(round(f * (alpha / 100.0) + b * (1 - alpha / 100.0)))
    return "%02X%02X%02X" % tuple(out)


def required(size):
    """WCAG AA: 4.5:1 for normal text, 3:1 for 24px+ (or 19px bold — we assume not)."""
    return 3.0 if size >= 24 else 4.5


def files():
    for dirpath, _dn, names in os.walk(SRC):
        for n in sorted(names):
            if n.endswith((".ts", ".tsx")):
                p = os.path.join(dirpath, n)
                yield os.path.relpath(p, SRC).replace("\\", "/"), open(p, encoding="utf-8").read()


def saturation(hexs):
    vals = [int(hexs[i:i + 2], 16) for i in (0, 2, 4)]
    return max(vals) - min(vals)


# ---- dark skin: read the palette straight out of src/index.css ----------
# The console is recoloured for [data-theme="dark"] by a class-by-class override
# sheet at the foot of index.css, not by editing 1317 literal-hex lines in the
# components. That sheet is the only place the dark values exist, so the audit
# parses IT (not a copy pasted into this script) into light->dark maps, then
# re-runs every text/background pair the source actually renders through those
# maps and measures the resulting contrast. If the sheet and the components
# drift - a text hex with no dark mapping that stays dark on a dark surface -
# the pair fails here, exactly as an unwired button would.
INDEX_CSS = os.path.join(SRC, "index.css")
DARK_VAR_RE = re.compile(r"(--[\w-]+)\s*:\s*(#[0-9A-Fa-f]{6})")
DARK_RULE_RE = re.compile(
    r"\.(bg|text|border|divide)-\\\[\\#([0-9A-Fa-f]{6})\\\][^{}]*\{[^}]*?var\((--[\w-]+)\)")


def parse_dark_sheet(css_text):
    """light-hex -> dark-hex maps for backgrounds and text, plus the dark page."""
    block = re.search(r'\[data-theme=["\']dark["\']\]\s*\{([^}]*)\}', css_text, re.S)
    vars_ = {}
    if block:
        for name, hexs in DARK_VAR_RE.findall(block.group(1)):
            vars_[name] = hexs[1:].upper()
    bg_map, fg_map = {}, {}
    for util, light_hex, var_name in DARK_RULE_RE.findall(css_text):
        dark_hex = vars_.get(var_name)
        if not dark_hex:
            continue
        if util == "bg":
            bg_map.setdefault(light_hex.upper(), dark_hex)
        elif util == "text":
            fg_map.setdefault(light_hex.upper(), dark_hex)
    return vars_, bg_map, fg_map


dark_vars = {}
DARK_BG, DARK_FG = {}, {}
residue_css = []
if os.path.isfile(INDEX_CSS):
    _css = open(INDEX_CSS, encoding="utf-8").read()
    dark_vars, DARK_BG, DARK_FG = parse_dark_sheet(_css)
    # A dark-skin hex of the retired palette must not sneak into the sheet; the
    # residue rule below only walks .ts/.tsx, so scan the CSS file here too.
    for _m in DARK_RESIDUE.finditer(_css):
        residue_css.append(("index.css", _css[:_m.start()].count("\n") + 1, _m.group(0)))
DARK_PAGE = dark_vars.get("--tw-page", "191C1B")
DARK_SURFACE2 = dark_vars.get("--tw-surface-2", "212524")
dark_contrast = []

contrast, focus_kills, unnamed, residue, motion, gradients = [], [], [], [], [], []
weak_greys = []
brand_leaks = []

for rel, text in files():
    for m in DARK_RESIDUE.finditer(text):
        residue.append((rel, text[:m.start()].count("\n") + 1, m.group(0)))
    # Retired product names anywhere in src, including the opt-in mock fixtures.
    # X-Nexus-Secret (webhook header) and nexus_token (localStorage key) are live wire
    # and storage identifiers, not copy - renaming them would break running n8n flows
    # and log every user out, so they stay and are exempt.
    for m in re.finditer(r"NEXUS|Nexus|AURELIA|Aurelia", text):
        line = text[:m.start()].count("\n")
        ctx = text.split("\n")[line]
        if "X-Nexus-Secret" in ctx or "nexus_token" in ctx:
            continue
        brand_leaks.append((rel, line + 1, ctx.strip()[:90]))
    for m in re.finditer(r"animate-pulse|animate-ping|animate-bounce", text):
        line = text[:m.start()].count("\n")
        ctx = "\n".join(text.split("\n")[max(0, line - 4):line + 4])
        # a live indicator (typing, streaming, polling) is an honest use of motion
        live = bool(re.search(r"typing|isTyping|streaming|polling|in flight|Sending", ctx, re.I))
        motion.append((rel, line + 1, m.group(0), live))
    for m in re.finditer(r"bg-gradient-to", text):
        gradients.append((rel, text[:m.start()].count("\n") + 1))

    for m in re.finditer(r"focus:outline-none|focus:outline-0", text):
        focus_kills.append((rel, text[:m.start()].count("\n") + 1))

    for off in icon_only_buttons(text):
        unnamed.append((rel, text[:off].count("\n") + 1))

    for i, line in enumerate(text.split("\n"), 1):
        if "className" not in line:
            continue
        tokens = TEXT_RE.findall(line)
        if not tokens:
            continue
        px = SIZE_RE.findall(line)
        size = int(px[0]) if px else next((v for k, v in NAMED.items() if k in line), 12)
        bgs = BG_RE.findall(line)
        for fg, _a in tokens:
            # Only washed-out *greys* are the mute-floor failure mode; saturated
            # semantic inks (teal, amber) are judged by contrast alone below.
            if saturation(fg) < 40 and lum(fg) > lum(MUTE_FLOOR) and not bgs:
                weak_greys.append("%s:%s #%s @%spx" % (rel, i, fg, size))
            if lum(fg) > lum(MUTE_FLOOR) and bgs and lum(bgs[0][0]) < 0.2:
                pass  # light text on a dark fill: correct, ignore
            if bgs:
                bhex, a = bgs[0]
                eff = composite(bhex, int(a), SURFACE) if a else bhex
                r = ratio(fg, eff)
                where = "#%s%s" % (bhex, "/" + a if a else "")
            else:
                r, where = min(ratio(fg, WHITE), ratio(fg, SURFACE)), "white/surface"
            if r < required(size):
                contrast.append((round(r, 2), size, rel, i, "#%s" % fg, where))
            # The same pair in the dark skin. Both colours are translated through
            # the override sheet; a hex with no mapping stays put (near-white text
            # already sitting on a brand fill, for instance, is correct in either
            # theme). A text tone that stays dark on a surface that went dark is
            # exactly a sheet/component drift, and fails here.
            dfg = DARK_FG.get(fg.upper(), fg.upper())
            if bgs:
                bhex, a = bgs[0]
                dbg = DARK_BG.get(bhex.upper(), bhex.upper())
                deff = composite(dbg, int(a), DARK_PAGE) if a else dbg
                dr = ratio(dfg, deff)
                dwhere = "#%s%s" % (dbg, "/" + a if a else "")
            else:
                dr = min(ratio(dfg, DARK_PAGE), ratio(dfg, DARK_SURFACE2))
                dwhere = "dark page/surface"
            if dr < required(size):
                dark_contrast.append((round(dr, 2), size, rel, i, "#%s->#%s" % (fg, dfg), dwhere))

# ---- per-view state coverage -------------------------------------------
# Reachability is not just the sidebar: the Dashboard quick-action strip and the
# mobile bottom bar navigate too. Collect every literal setActiveTab() target in
# the app, then keep only the ones App.tsx actually routes (that filter drops the
# local sub-tab setters in views such as SafetyPrivacyDeskView, which reuse the
# same setActiveTab name for their own useState).
shell = open(os.path.join(SRC, "components", "layout", "AppShell.tsx"), encoding="utf-8").read()
app = open(os.path.join(SRC, "App.tsx"), encoding="utf-8").read()
routed = set(re.findall(r"case '(\w[\w-]*)'", app))
nav_ids = set(re.findall(r"id: '(\w[\w-]*)' as NavTab", shell)) | set(re.findall(r"\{ id: '(\w[\w-]*)',", shell))
hops = set()
for root, _dirs, files in os.walk(SRC):
    for fname in files:
        if fname.endswith((".ts", ".tsx")):
            body = open(os.path.join(root, fname), encoding="utf-8").read()
            hops |= set(re.findall(r"setActiveTab\('(\w[\w-]*)'\)", body))
linked = nav_ids | (hops & routed)
orphan_tabs = sorted(routed - linked - {"settings"})

# ---- demo fixtures must announce themselves ---------------------------
# VITE_USE_MOCK makes mock data opt-in, but the built bundle ships the fixtures either
# way and a fixture screen is indistinguishable from live data on screen. So the opt-in
# is only honest while the UI labels it: delete the banner and this audit fails.
api_client = open(os.path.join(SRC, "services", "apiClient.ts"), encoding="utf-8").read()
unlabelled_demo = []
if "VITE_USE_MOCK" in api_client:
    if not re.search(r"\bIS_MOCK\b", api_client):
        unlabelled_demo.append("services/apiClient.ts: the mock opt-in is not exported, so no view can label it")
    if not (re.search(r"\bIS_MOCK\b", shell) and re.search(r"Demo data", shell)):
        unlabelled_demo.append("layout/AppShell.tsx: fixtures are opt-in but nothing says \"Demo data\" on screen")
    for extra in ("views/LoginView.tsx",):
        path = os.path.join(SRC, "components", extra)
        if os.path.isfile(path) and "IS_MOCK" not in open(path, encoding="utf-8").read():
            unlabelled_demo.append("%s: accepts any credentials in demo mode without saying so" % extra)

# ---- public marketing site: fixtures and unbacked gates ----------------
# Everything a visitor can open without signing in is a claim about the product:
# index.html and app.html (the two build entries) plus every file in public/ that the
# landing page embeds. These pages are static: their catalogue is a hardcoded HOMES
# array, their market figures are generated in the page, and the only live calls are
# /auth/* and a map geocoder. So a sentence in present tense about a message sent, an
# escrow holding money, a check a reviewer ran or an ID verified is a claim no code
# supports. Each phrase below was found in this repo and is not backed.
PUBLIC_ISSUES = []
FRONTEND_ROOT = os.path.normpath(os.path.join(SRC, ".."))
LOGIN_VIEW = os.path.join(SRC, "components", "views", "LoginView.tsx")
public_forbidden = [
    "Live market intelligence",         # MKT/series() are generated, not fetched
    "from registered sales",             # KPI caption over a fixture median
    "History from registry transactions",
    "27 languages",                      # interface ships in three
    "Passkey on",                         # no WebAuthn in the backend
    "Every view is logged and can't be edited",
    "Independent penetration tests",
    "locked in licensed escrow desk",
    "Your money goes to a licensed escrow",
    "deposits only go to a licensed escrow",
    "Registry-checked listings",
    # escrow partner accounts that do not exist yet
    "Deposits go to a licensed escrow",
    "Deposits only ever go to a licensed escrow",
    "Real deposits only go to a licensed escrow",
    "Your deposit goes to a licensed escrow",
    "held by escrow partner",
    # side effects the page cannot perform (there is no send anywhere in it)
    # Anchored on toast(' where the same words are legitimate elsewhere: "Offer sent" is
    # a real milestone label, toast('Offer sent') is a claim that someone was told.
    "toast('Reminder sent",
    "toast('Alert created",
    "has been notified",
    "vetted technicians notified",
    "toast('Split agreement sent for e-signature",
    "toast('Renewal agreement generated",
    "toast('New code sent",
    "toast('Shared on WhatsApp",
    "toast('Your home is live",
    "toast('Offer sent",
    "toast('Application sent",
    "toast('Request sent",
    "toast('Rules saved",
    "We email them for you",
    # verification and identity nobody has run
    "Confirmed with an official source or professional",
    "we'll chase them before you pay",
    "Teyrano keeps the payment step locked",
    "You'll get a WhatsApp the moment",
    "Agents now see you as a verified buyer",
    "Verified buyers get replies",
    "Passport or national ID · done once",
    # assistant capabilities
    "in English, Hinglish or Arabic",
    "closed a median 3.4% under asking",
    "Based on ${n} recent sales",
    "sales in the last 9 months",            # a count of sales no record backs
    "whose identity Teyrano has verified",    # identity checks are not enabled
    "computed from the platform's own records",  # the page reads no records at all
    "Faster than 82% of agents",
    "not found elsewhere online",            # reverse-image search is not built
    "reviews reports within 24 hours",
    # privacy absolutes no code enforces. RAG retrieves chunks from the workspace's own
    # indexed Documents and sends them to the configured provider, so the assistant CAN
    # see anything the user indexes (an ID doc included); and whether that provider
    # trains on the data is set by the provider's agreement, not by this app. The rest
    # of this page already says "Aspiration, not configuration" - these two absolutes
    # contradicted the panel they sat under.
    "never sees your ID documents",
    "never used to train AI models",
]


def scan_public(path, name):
    """Every shipped HTML page: unbacked claims, and labels where fixtures are shown."""
    text = open(path, encoding="utf-8").read()
    for phrase in public_forbidden:
        # Every occurrence, not the first: fixing one sentence must not hide the next copy
        # of the same claim further down the page.
        start = 0
        while True:
            at = text.find(phrase, start)
            if at < 0:
                break
            line = text[:at].count("\n") + 1
            PUBLIC_ISSUES.append(
                "%s:%d asserts a capability the code does not have: %r" % (name, line, phrase))
            start = at + len(phrase)
    # A page that renders a hardcoded inventory must say so on the page, not only in a
    # footer, because that is where a visitor reads prices and checkmarks as real.
    if re.search(r"(let|const|var)\s+HOMES\s*=\s*\[", text):
        if 'id="preview-notice"' not in text:
            PUBLIC_ISSUES.append("%s: fixture catalogue with no preview notice on the page" % name)
        if ">Example</span>" not in text:
            PUBLIC_ISSUES.append("%s: listing cards do not mark each home as an example" % name)
    return text


shipped_html = [os.path.join(FRONTEND_ROOT, "index.html"),
                os.path.join(FRONTEND_ROOT, "app.html")]
pub_dir = os.path.join(FRONTEND_ROOT, "public")
if os.path.isdir(pub_dir):
    shipped_html += sorted(os.path.join(pub_dir, f) for f in os.listdir(pub_dir) if f.endswith(".html"))
for p in shipped_html:
    if os.path.isfile(p):
        scan_public(p, os.path.relpath(p, FRONTEND_ROOT).replace(os.sep, "/"))

# ---- shipped HTML must actually parse ---------------------------------
# index.html carries one inline classic script of ~275k characters. A single
# unescaped apostrophe inside one of its strings is a SyntaxError that kills the
# whole public app, and no other gate sees it: Vite copies an inline <script>
# through without parsing it, tsc only looks at src/, and this file's copy checks
# are textual. So hand every inline script to node itself before shipping.
JS_SCRIPT = re.compile(r"<script([^>]*)>([\s\S]*?)</script>", re.I)
JS_ATTR = re.compile(r"(?<![-\w])type\s*=\s*[\"']([^\"']+)[\"']", re.I)
JS_AS_SCRIPT = {"text/javascript", "application/javascript"}
broken_js = []


def check_inline_js(path, name):
    """Syntax-only check, via `node --check`. Parse-only, so nothing is executed."""
    text = open(path, encoding="utf-8").read()
    node = shutil.which("node") or shutil.which("node.exe")
    if not node:
        return ["%s: node is not on PATH, so the inline scripts were NOT parsed - "
                "this gate cannot be trusted here" % name]
    findings = []
    for m in JS_SCRIPT.finditer(text):
        attrs, body = m.group(1), m.group(2)
        if re.search(r"\bsrc\s*=", attrs, re.I) or not body.strip():
            continue
        tm = JS_ATTR.search(attrs)
        tval = tm.group(1).strip().lower() if tm else ""
        if tval and tval not in JS_AS_SCRIPT | {"module"}:
            continue  # application/ld+json, importmap, text/template: not JS
        # A temp dir outside the repo, so no package.json "type" reinterprets the file.
        # --check on a .mjs allows import/export and top-level await; .js is classic.
        suffix = ".mjs" if tval == "module" else ".js"
        fd, tmp = tempfile.mkstemp(suffix=suffix)
        try:
            with os.fdopen(fd, "w", encoding="utf-8") as fh:
                fh.write(body)
            proc = subprocess.run([node, "--check", tmp], capture_output=True, text=True)
            if proc.returncode:
                tail = [ln for ln in (proc.stderr or "").strip().splitlines() if ln.strip()][-4:]
                line = text[:m.start()].count("\n") + 1
                findings.append("%s:%d  inline <script> does not parse - the page cannot run: %s"
                                % (name, line, " | ".join(tail)[:400]))
        finally:
            os.remove(tmp)
    return findings


for p in shipped_html:
    if os.path.isfile(p):
        broken_js += check_inline_js(p, os.path.relpath(p, FRONTEND_ROOT).replace(os.sep, "/"))

# The founder documents exist twice: frontend/<name>.html and frontend/public/<name>.html.
# Only the public/ copy is served; the other is a leftover. Today they match, and a silent
# divergence would mean editing a file that no visitor ever sees.
if os.path.isdir(pub_dir):
    for f in os.listdir(pub_dir):
        twin = os.path.join(FRONTEND_ROOT, f)
        if f.endswith(".html") and os.path.isfile(twin):
            a = open(twin, "rb").read()
            b = open(os.path.join(pub_dir, f), "rb").read()
            if a != b:
                PUBLIC_ISSUES.append(
                    "%s: the served copy in public/ and the copy at frontend/ differ - "
                    "one of them is a file nobody reads" % f)

if os.path.isfile(LOGIN_VIEW):
    login_copy = open(LOGIN_VIEW, encoding="utf-8").read()
    for phrase in public_forbidden:
        if phrase in login_copy:
            PUBLIC_ISSUES.append("views/LoginView.tsx asserts a capability the code does not have: %r" % phrase)

# The signed-in assistant is the same class of claim as the public page. `/ai/chat`
# answers from a keyword-matched template by default and only calls a model when a live
# provider is configured, so the source of truth is the stored per-message provenance
# label - and copy must not blanket-claim either way. The wording that made a template
# read as a model answer must not come back; each phrase below was in this file and is
# not backed by the endpoint.
ASSISTANT_VIEW = os.path.join(VIEWS, "AIAgentChatView.tsx")
assistant_forbidden = [
    "AI Real Estate Advisor",
    "Answers from active listings and your stored preferences",
    "if there is no match, it says so",
]
assistant_claims = []
if os.path.isfile(ASSISTANT_VIEW):
    assistant_copy = open(ASSISTANT_VIEW, encoding="utf-8").read()
    for phrase in assistant_forbidden:
        if phrase in assistant_copy:
            assistant_claims.append(
                "views/AIAgentChatView.tsx claims a capability the endpoint does not have: %r" % phrase)
    if "ai_generated" not in assistant_copy or "no model called" not in assistant_copy:
        assistant_claims.append(
            "views/AIAgentChatView.tsx: replies no longer carry the stored provenance label, "
            "so a template is displayed as an AI answer")
    # The AVM must not silently assume a jurisdiction. Sending a hardcoded country
    # valued every home under one currency + one statutory pack (a Dubai home priced in
    # ₹ with Indian stamp duty). The country has to come from user state (valuationCountry).
    if re.search(r"country_code:\s*'IN'", assistant_copy):
        assistant_claims.append(
            "views/AIAgentChatView.tsx hardcodes the AVM jurisdiction to 'IN' instead of a "
            "user-selected country (wrong currency and wrong statutory costs for any non-IN home)")

# The listing cards in the signed-in catalogue render from `/search/properties`, whose
# property brief carries NO media field, and every seeded home returns `media: []`. So a
# card that states a photo exists somewhere ("in the passport") asserts content the row it
# was handed does not carry - the same unbacked-claim class the public site forbids. If the
# catalogue ever learns to show real photos, delete this phrase ONLY with a data-backed
# image render beside it, not by removing the guard.
DISCOVERY_VIEW = os.path.join(VIEWS, "PropertyDiscoveryView.tsx")
discovery_forbidden = [
    "Photo available in passport",   # card has no media in its payload; unconditional claim is fabricated
]
discovery_claims = []
if os.path.isfile(DISCOVERY_VIEW):
    discovery_copy = open(DISCOVERY_VIEW, encoding="utf-8").read()
    for phrase in discovery_forbidden:
        if phrase in discovery_copy:
            discovery_claims.append(
                "views/PropertyDiscoveryView.tsx asserts a photo the listing data does not carry: %r" % phrase)

# Same doctrine across every signed-in view: copy must trace to an endpoint, a column or
# a stored record (invariant 12). "auditable registry evidence" named an integration that
# does not exist - no registry feed is connected (LoginView says so honestly), and the
# verification ledger in this deployment starts empty. "Source-Labelled Trust" promised a
# per-score source label the cards never render; the stored fact they DO show is
# verification_level. "Registry check N" is exempt - it labels the auditor-recorded badge
# itself, in the trust desk and the public map, exactly as the backend names it.
VIEW_FORBIDDEN = {
    "auditable registry evidence": "names a registry integration that is not connected",
    "Source-Labelled Trust": "promises a source label the cards do not render",
    # "Zero-Training Guarantee Active" / "100% Private" presented an enforced privacy
    # state. Nothing here opts out of, or can observe, provider-side training - the
    # query and retrieved chunks go to whichever LLM provider is configured. What IS
    # enforced (and tested) is server-side workspace segregation, so the banner must
    # claim that, not a guarantee the app cannot keep.
    "Zero-Training Guarantee": "asserts a training opt-out no code enforces or observes",
    "100% Private": "absolute privacy claim while data is sent to a third-party provider",
}
view_claims = []
if os.path.isdir(VIEWS):
    for name in sorted(os.listdir(VIEWS)):
        if not name.endswith(".tsx"):
            continue
        body = open(os.path.join(VIEWS, name), encoding="utf-8").read()
        for phrase, why in VIEW_FORBIDDEN.items():
            if phrase in body:
                view_claims.append("views/%s claims %r - %s" % (name, phrase, why))

# A default value is not a measurement. `trust_score` is NOT NULL in the store, so an
# unverified home reads back the column default (0.0) - identical on screen to a home
# scored zero after review. The one fact that separates them is `is_verified`, so every
# read that DISPLAYS the score must branch on it (the app's own rule: absence renders as
# a dash, never as a zero). `?? 0` is the same collapse written explicitly. Interface
# declarations are type-only and skipped. If a real trust measurement ever lands, delete
# this rule only by gating every render on that data - not by removing the guard.
trust_reads = []
if os.path.isdir(VIEWS):
    for name in sorted(os.listdir(VIEWS)):
        if not name.endswith(".tsx"):
            continue
        body = open(os.path.join(VIEWS, name), encoding="utf-8").read()
        depth = 0
        for lineno, line in enumerate(body.split("\n"), 1):
            if "trust_score" in line and (
                    re.search(r"\?\?\s*0", line)
                    or re.search(r"plain\([^)]*trust_score", line)
                    or re.search(r"Math\.round\([^)]*trust_score", line)):
                # depth < 0 at the match means the '{expr}' of a guarding ternary opened
                # on an earlier line and has not closed - the same shape the card fix uses.
                if "is_verified" not in line and depth >= 0:
                    trust_reads.append("views/%s:%d renders trust_score without an is_verified gate"
                                       % (name, lineno))
            depth += line.count("{") - line.count("}")

NON_DATA_VIEWS = {"LoginView.tsx"}  # no fetch, so no loading/empty contract

# ---- buyer preview: honesty labels are load-bearing (hard rule) ----------
# The buyer bundle (src/browse + src/components/ui + browse.html) renders sample data
# only - no listings, payments, escrow, registry or eligibility backend is connected.
# Three invariants keep the preview honest, and each bites on the copy or component
# that broke it (falsify-first: invert one and this section must go red):
#  1. every public_forbidden absolutes list applies here too, so a phrase retired from
#     the marketing site cannot resurface as a buyer-app claim;
#  2. the SAMPLE chip, the PriceBox "Estimate" note and the ProofBar "\u00b7 sample" suffix
#     may not be deleted while is-sample data is rendered;
#  3. no buyer file may assert a full pass ("... checks passed") or a live map tile.
BUYER_UI = os.path.join(SRC, "components", "ui")
BUYER_BROWSE = os.path.join(SRC, "browse")


def buyer_sources():
    for d in (BUYER_BROWSE, BUYER_UI):
        if os.path.isdir(d):
            for dirpath, _dn, names in os.walk(d):
                for n in sorted(names):
                    if n.endswith((".ts", ".tsx")):
                        p = os.path.join(dirpath, n)
                        yield os.path.relpath(p, SRC).replace("\\", "/"), open(p, encoding="utf-8").read()
    html = os.path.join(FRONTEND_ROOT, "browse.html")
    if os.path.isfile(html):
        yield "browse.html", open(html, encoding="utf-8").read()


buyer_issues = []
BUYER_FORBIDDEN = list(public_forbidden) + [
    "checks passed",          # the ProofBar counts checks SHOWN on sample data, never passes
    "leaflet", "unpkg.com",   # the preview map is self-contained; tile loaders mean network + false "live"
]
buyer_tsx = []
for rel, text in buyer_sources():
    if rel.endswith(".tsx"):
        buyer_tsx.append((rel, text))
    low = text.lower()
    for phrase in BUYER_FORBIDDEN:
        start = 0
        while True:
            at = low.find(phrase.lower(), start)
            if at < 0:
                break
            line = text[:at].count("\n") + 1
            buyer_issues.append(
                "%s:%d asserts a capability the sample preview does not have: %r" % (rel, line, phrase))
            start = at + len(phrase)

# The labels must be present, not merely not-forbidden: a missing guard is a red gate,
# not silence. Each check names the component that lost its honesty label. Key by
# basename so the require list reads as the file the reviewer would open.
by_name = {os.path.basename(rel): text for rel, text in buyer_tsx}


def require_label(fname, needle, why):
    body = by_name.get(fname, "")
    if needle not in body:
        buyer_issues.append("components/ui/%s lost its label %r - %s" % (fname, needle, why))


require_label("listingCard.tsx", "SAMPLE", "every sample card must carry the chip")
require_label("pricing.tsx", "Verify before paying", "the all-in figure must stay an estimate")
require_label("primitives.tsx", "\u00b7 sample", "the ProofBar label must not read as a real pass")

views = []
if os.path.isdir(VIEWS):
    for name in sorted(os.listdir(VIEWS)):
        if not name.endswith(".tsx"):
            continue
        text = open(os.path.join(VIEWS, name), encoding="utf-8").read()
        views.append({
            "name": name,
            "heading": bool(re.search(r"<h[12][\s>]", text)),
            "loading": bool(re.search(r"[Ll]oading|isFetching|inFlight|await ", text)),
            "empty": bool(re.search(r"length === 0|length < 1|\.length\s*===?\s*0|[Nn]o\s+[\w'\-]+\s*(yet|found|recorded|rooms|leads|events|matches|results|data)", text)),
            "error": bool(re.search(r"[Ee]rror|catch", text)),
            "fabricated": bool(re.search(r"\bmock|\bstub\b|\bfake", text, re.I)),
        })

# ---- retired v2 design tokens in console surfaces and design docs -----------
# Task R2 adopted v3, so the paper theme must not survive anywhere it would be copied
# from again. Scope is deliberate, and each exclusion has a reason:
#   - console surfaces: src/** (.ts/.tsx/.css), tailwind.config.js, app.html
#   - design docs: top-level docs/*.md plus the operative rule file, MINUS the inbound
#     REFOCUS pack (docs/REFOCUS.md, docs/UI_PACK.md), which quote the old hexes as the
#     problem they are asking to be fixed, and minus docs/slices/**, which is per-task
#     evidence that has to name the values it replaced.
#   - the four public HTML surfaces (frontend/index.html, frontend/public/*.html) and the
#     prerenderer (scripts/prerender-pages.mjs) ARE scanned. Task P1 rebuilt the public
#     homepage and restyled map.html / 404.html / the prerendered pages to the v3 sheet, so
#     a retired token left in any of them is now a real finding, not one R2 cannot fix.
retired = []
REPO_ROOT = os.path.normpath(os.path.join(FRONTEND_ROOT, ".."))
PACK_DOCS = {"REFOCUS.md", "UI_PACK.md"}

retired_paths = []
for _dp, _dn, _names in os.walk(SRC):
    for _n in sorted(_names):
        if _n.endswith((".ts", ".tsx", ".css")):
            _p = os.path.join(_dp, _n)
            retired_paths.append(("src/" + os.path.relpath(_p, SRC).replace("\\", "/"), _p))
retired_paths += [
    ("tailwind.config.js", os.path.join(FRONTEND_ROOT, "tailwind.config.js")),
    ("app.html", os.path.join(FRONTEND_ROOT, "app.html")),
    # P1 closed the public-page exclusion: the homepage, the two public HTML pages it shares
    # the sheet with, and the prerenderer that stamps the /buy/* pages are all in scope now.
    ("index.html", os.path.join(FRONTEND_ROOT, "index.html")),
    ("scripts/prerender-pages.mjs", os.path.join(FRONTEND_ROOT, "scripts", "prerender-pages.mjs")),
    (".qoder/rules/design-audit.md", os.path.join(REPO_ROOT, ".qoder", "rules", "design-audit.md")),
]
if os.path.isdir(pub_dir):
    for _n in sorted(os.listdir(pub_dir)):
        if _n.endswith(".html"):
            retired_paths.append(("public/" + _n, os.path.join(pub_dir, _n)))
_docs = os.path.join(REPO_ROOT, "docs")
if os.path.isdir(_docs):
    for _n in sorted(os.listdir(_docs)):
        if (_n.endswith(".md") and _n not in PACK_DOCS
                and not _n.upper().startswith("CHANGELOG")):
            retired_paths.append(("docs/" + _n, os.path.join(_docs, _n)))

for rel, path in retired_paths:
    if not os.path.isfile(path):
        continue
    low = open(path, encoding="utf-8").read().lower()
    for token, why in sorted(RETIRED_V2_TOKENS.items()):
        start = 0
        while True:
            j = low.find(token, start)
            if j < 0:
                break
            # Report every occurrence: fixing one line must not hide the next one that
            # still tells somebody to use the retired value.
            retired.append("%s:%s  %s  -  %s" % (rel, low[:j].count("\n") + 1, token, why))
            start = j + 1

fails = 0


def section(title, rows, note=""):
    global fails
    print("\n### %s" % title)
    if not rows:
        print("  clean")
        return
    fails += len(rows)
    for r in rows:
        print("  %s" % (r if isinstance(r, str) else " ".join(map(str, r))))
    if note:
        print("  %s" % note)


print("### CONTRAST BELOW AA")
if not contrast:
    print("  clean")
else:
    fails += len(contrast)
    seen = set()
    for r, size, rel, i, fg, bg in sorted(contrast):
        if (fg, bg) in seen:
            continue
        seen.add((fg, bg))
        print("  %.2f:1  %spx  %s:%s  %s on %s" % (r, size, rel, i, fg, bg))
    print("  (%d occurrences, %d distinct pairs)" % (len(contrast), len(seen)))

print("\n### DARK CONTRAST BELOW AA (src/index.css override sheet)")
if not dark_contrast:
    print("  clean")
else:
    fails += len(dark_contrast)
    seen = set()
    for r, size, rel, i, fg, bg in sorted(dark_contrast):
        if (fg, bg) in seen:
            continue
        seen.add((fg, bg))
        print("  %.2f:1  %spx  %s:%s  %s -> %s on %s" % (r, size, rel, i, fg.split('->')[0], fg.split('->')[1], bg))
    print("  (%d occurrences, %d distinct pairs)" % (len(dark_contrast), len(seen)))

section("TEXT LIGHTER THAN THE #5F646D MUTE FLOOR (greys only)", sorted(set(weak_greys))[:12])
if len(weak_greys) > 12:
    print("  ... %d total" % len(weak_greys))

section("LEGACY BRAND NAME IN USER-FACING STRING",
        ["%s:%s  %s" % (r, i, c) for r, i, c in brand_leaks])

section("FOCUS RING SUPPRESSED (focus:outline-none)",
        ["%s:%s" % (r, i) for r, i in focus_kills[:15]])

section("ICON-ONLY BUTTONS WITH NO ACCESSIBLE NAME",
        ["%s:%s" % (r, i) for r, i in unnamed])

section("DARK-SKIN TOKEN RESIDUE", ["%s:%s %s" % (r, i, t) for r, i, t in (residue + residue_css)[:15]])

section("RETIRED PAPER-THEME / SERIF TOKEN IN A CONSOLE SURFACE OR DESIGN DOC (hard rule)",
        sorted(set(retired)))

print("\n### MOTION")
for rel, i, tok, live in motion:
    print("  %-44s line %-4s %s  %s" % (rel, i, tok, "OK (live state)" if live else "REVIEW (static state)"))
fails += sum(1 for _r, _i, _t, live in motion if not live)

print("\n### GRADIENTS (surface-on-surface photo placeholders are intentional; anything else is not)")
for rel, i in gradients:
    print("  %s:%s" % (rel, i))

print("\n### VIEW STATE COVERAGE")
print("  %-34s %8s %8s %7s %7s" % ("view", "heading", "loading", "empty", "error"))
for v in views:
    if v["name"] in NON_DATA_VIEWS:
        continue
    complete = all([v["heading"], v["loading"], v["empty"], v["error"]])
    if complete and "--all" not in sys.argv:
        continue
    print("  %-34s %8s %8s %7s %7s" % (
        v["name"],
        *["yes" if v[k] else "NO" for k in ("heading", "loading", "empty", "error")]))
    if not v["heading"]:
        fails += 1

print("\n### VIEWS ROUTED IN App.tsx BUT UNREACHABLE FROM ANY NAVIGATION HOP")
if not orphan_tabs:
    print("  clean")
else:
    print("  %s" % ", ".join(orphan_tabs))
    print("  (dead surface area: link them or delete the views)")

print("\n### FABRICATION SCAN (mock/stub/fake wording in views) - review, not a failure")
hits = [v["name"] for v in views if v["fabricated"]]
print("  %s" % (", ".join(hits) if hits else "clean"))

section("DEMO FIXTURES WITHOUT AN ON-SCREEN LABEL (hard rule)", unlabelled_demo)
section("PUBLIC SITE CLAIMING MORE THAN THE CODE DOES (hard rule)", PUBLIC_ISSUES)
section("CONSOLE ASSISTANT CLAIMING A MODEL THAT IS NOT CALLED (hard rule)", assistant_claims)
section("LISTING CARD ASSERTING A PHOTO NOT PRESENT IN ITS DATA (hard rule)", discovery_claims)
section("CONSOLE VIEW CLAIMING EVIDENCE THE BACKEND DOES NOT HOLD (hard rule)", view_claims)
section("TRUST SCORE DEFAULT RENDERED AS A MEASUREMENT (hard rule)", trust_reads)
section("SHIPPED HTML WITH AN INLINE SCRIPT THAT DOES NOT PARSE (hard rule)", sorted(set(broken_js)))
section("BUYER PREVIEW LOSING A HONESTY LABEL OR CLAIMING A WIRED CAPABILITY (hard rule)", buyer_issues)

print("\n%d finding(s)" % fails)
sys.exit(1 if fails else 0)
