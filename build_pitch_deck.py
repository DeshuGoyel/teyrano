"""Generate an HONEST Teyrano investor deck (.pptx) from real, code-traceable facts.

Every number/name/claim traces to the repo:
  - openapi.json  -> 145 endpoint paths, ~20 domains
  - pytest collect-> 292 backend tests
  - vitest run    -> 29 frontend unit tests (+ a Playwright browser suite)
  - AppShell.tsx  -> 15 product screens, 5 market hubs, 3 roles
  - code (payments/rag/imports/privacy/verifications) -> feature claims
Anything not yet live is written as "integration-ready, pending <X>" per ai-honesty.md #12.
"""
from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE
from pptx.oxml.ns import qn

# ---- palette ----
BG_DARK = RGBColor(0x0B, 0x12, 0x20)
BG      = RGBColor(0x0F, 0x17, 0x2A)
CARD    = RGBColor(0x16, 0x22, 0x3A)
BORDER  = RGBColor(0x2A, 0x3A, 0x57)
TEXT    = RGBColor(0xE6, 0xED, 0xF3)
MUTED   = RGBColor(0x9F, 0xB0, 0xC8)
FAINT   = RGBColor(0x6B, 0x7C, 0x94)
GOLD    = RGBColor(0xC8, 0xA2, 0x4B)
EMERALD = RGBColor(0x34, 0xD3, 0x99)
FONT    = "Segoe UI"

prs = Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)
BLANK = prs.slide_layouts[6]
SW, SH = 13.333, 7.5


def slide(bg=BG):
    s = prs.slides.add_slide(BLANK)
    s.background.fill.solid()
    s.background.fill.fore_color.rgb = bg
    return s


def box(s, x, y, w, h):
    tb = s.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_right = Pt(0)
    tf.margin_top = tf.margin_bottom = Pt(0)
    return tf


def para(tf, runs, first=False, align=PP_ALIGN.LEFT, space_before=0, line=None):
    p = tf.paragraphs[0] if first else tf.add_paragraph()
    p.alignment = align
    if space_before:
        p.space_before = Pt(space_before)
    if line:
        p.line_spacing = line
    for txt, sz, col, bold in runs:
        r = p.add_run()
        r.text = txt
        r.font.size = Pt(sz)
        r.font.color.rgb = col
        r.font.bold = bold
        r.font.name = FONT
    return p


def text(s, x, y, w, h, runs, align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.TOP, line=None):
    tf = box(s, x, y, w, h)
    tf.vertical_anchor = anchor
    para(tf, runs, first=True, align=align, line=line)
    return tf


def rect(s, x, y, w, h, fill=CARD, line=BORDER, lw=1.0, shape=MSO_SHAPE.ROUNDED_RECTANGLE, adj=None):
    sp = s.shapes.add_shape(shape, Inches(x), Inches(y), Inches(w), Inches(h))
    sp.fill.solid()
    sp.fill.fore_color.rgb = fill
    if line is None:
        sp.line.fill.background()
    else:
        sp.line.color.rgb = line
        sp.line.width = Pt(lw)
    sp.shadow.inherit = False
    if adj is not None and shape == MSO_SHAPE.ROUNDED_RECTANGLE:
        try:
            sp.adjustments[0] = adj
        except Exception:
            pass
    sp.text_frame.word_wrap = True
    return sp


def oval_outline(s, x, y, w, h, color=GOLD, lw=1.5):
    sp = s.shapes.add_shape(MSO_SHAPE.OVAL, Inches(x), Inches(y), Inches(w), Inches(h))
    sp.fill.background()
    sp.line.color.rgb = color
    sp.line.width = Pt(lw)
    sp.shadow.inherit = False
    return sp


def dot(s, x, y, d, color=EMERALD):
    sp = s.shapes.add_shape(MSO_SHAPE.OVAL, Inches(x), Inches(y), Inches(d), Inches(d))
    sp.fill.solid()
    sp.fill.fore_color.rgb = color
    sp.line.fill.background()
    sp.shadow.inherit = False
    return sp


def header(s, title, sub=None, y=0.62):
    text(s, 0.9, y, 11.5, 0.85, [(title, 30, TEXT, True)])
    if sub:
        text(s, 0.9, y + 0.66, 11.5, 0.6, [(sub, 13.5, MUTED, False)])


# =========================================================================
# Slide 1 — Cover (dark minimal + geometric anchor)
# =========================================================================
s = slide(BG_DARK)
oval_outline(s, 8.15, 1.5, 4.4, 4.4, GOLD, 1.75)
oval_outline(s, 9.05, 2.4, 2.6, 2.6, BORDER, 1.0)
dot(s, 11.55, 2.72, 0.28, EMERALD)
text(s, 0.95, 2.35, 7.4, 1.3, [("TEYRANO", 62, TEXT, True)])
rect(s, 0.98, 3.62, 1.9, 0.035, fill=GOLD, line=None, shape=MSO_SHAPE.RECTANGLE)
text(s, 0.95, 3.82, 7.0, 0.7, [("The real-estate operating system that shows its work.", 20, GOLD, False)])
text(s, 0.95, 4.6, 7.1, 1.1,
     [("Buyer, seller and broker workflows \u2014 with AI that carries a provenance trail, "
       "and escrow where the guarantee is earned, never asserted.", 13.5, MUTED, False)], line=1.15)
text(s, 0.95, 6.7, 8.0, 0.4,
     [("Investor preview  \u00b7  commit 0019cbd  \u00b7  November 2026", 11, FAINT, False)])

# =========================================================================
# Slide 2 — The problem (three cards)
# =========================================================================
s = slide()
header(s, "The trust gap in property tech",
       "Three failure modes buyers, brokers and regulators keep hitting.")
cards = [
    ("Unverifiable listings",
     "Stale, duplicated and unowned inventory floods portals. Nothing tells you whether a "
     "listing is real \u2014 or who is actually allowed to sell it."),
    ("AI that invents",
     "Assistants return confident prose \u2014 and real-looking citations \u2014 even when the "
     "model errored out or had nothing to retrieve."),
    ("Opaque money & title",
     "Payments and ownership checks get shown as \u201csettled\u201d or \u201cverified\u201d before the "
     "underlying condition has actually passed."),
]
cx, cw, gap = 0.9, 3.66, 0.3
for i, (t, b) in enumerate(cards):
    x = cx + i * (cw + gap)
    rect(s, x, 2.0, cw, 4.4, adj=0.045)
    tf = box(s, x + 0.32, 2.35, cw - 0.64, 3.8)
    para(tf, [(t, 19, GOLD, True)], first=True)
    para(tf, [(b, 13.5, TEXT, False)], space_before=14, line=1.25)

# =========================================================================
# Slide 3 — Hero big number: the core invariant
# =========================================================================
s = slide()
text(s, 1.0, 1.15, 4.6, 3.4, [("0", 230, GOLD, True)], align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.MIDDLE)
text(s, 1.15, 4.55, 4.3, 0.7, [("silent fallbacks", 22, TEXT, True)], align=PP_ALIGN.LEFT)
rect(s, 5.75, 1.5, 6.65, 4.9, adj=0.03)
tf = box(s, 6.15, 1.95, 5.9, 4.1)
para(tf, [("A provider that fails, is unreachable or is missing a key raises an error and "
           "stores nothing \u2014 it never returns canned prose.", 15, TEXT, False)], first=True, line=1.3)
para(tf, [("No answer generated means no citations attached.", 15, TEXT, False)], space_before=14, line=1.3)
para(tf, [("Every assistant message records ", 15, TEXT, False),
          ("ai_generated", 15, EMERALD, True),
          (" plus the real ", 15, TEXT, False),
          ("model_provider / model_used", 15, EMERALD, True),
          ("; NULL is labelled \u201cunknown\u201d \u2014 never an AI answer.", 15, TEXT, False)],
     space_before=14, line=1.3)
text(s, 6.15, 6.05, 5.9, 0.6,
     [("Dev \u201cmock\u201d output is prefixed [no AI provider configured]; production refuses to boot on it.",
       11.5, FAINT, False)], line=1.2)

# =========================================================================
# Slide 4 — Two-column comparison: the honesty contract
# =========================================================================
s = slide()
header(s, "The honesty contract",
       "The difference is enforced by tests, not by a slide.")
lx, rx, cw2 = 0.9, 6.85, 5.55
rect(s, lx, 1.95, cw2, 0.62, fill=CARD, line=BORDER)
text(s, lx + 0.28, 2.06, cw2 - 0.5, 0.5, [("Where ordinary proptech AI breaks", 15, MUTED, True)])
rect(s, rx, 1.95, cw2, 0.62, fill=CARD, line=BORDER)
text(s, rx + 0.28, 2.06, cw2 - 0.5, 0.5, [("The Teyrano invariant", 15, EMERALD, True)])
rows = [
    ("Canned paragraph served when the provider 500s", "Raises, returns 503, stores nothing invented"),
    ("Citations glued to fabricated text", "Citations only where the text came from them"),
    ("An \u201cAI\u201d badge stamped on everything", "ai_generated + named provider; NULL = unknown"),
    ("A keyword match sold as a \u201csearch\u201d", "Says what was selected and on what basis"),
]
ry = 2.85
for i, (l, r) in enumerate(rows):
    y = ry + i * 1.02
    rect(s, lx, y, cw2, 0.9, adj=0.08)
    text(s, lx + 0.28, y + 0.12, cw2 - 0.56, 0.66, [(l, 13, TEXT, False)], anchor=MSO_ANCHOR.MIDDLE, line=1.15)
    rect(s, rx, y, cw2, 0.9, adj=0.08, line=RGBColor(0x2B, 0x5A, 0x4A))
    text(s, rx + 0.28, y + 0.12, cw2 - 0.56, 0.66, [(r, 13, TEXT, False)], anchor=MSO_ANCHOR.MIDDLE, line=1.15)

# =========================================================================
# Slide 5 — Timeline: escrow
# =========================================================================
s = slide()
header(s, "Escrow: the guarantee is earned, never asserted",
       "Seven registry checks start UNVERIFIED; release is integrity-gated.")
steps = [
    ("Hold opened", "Token hold recorded against the deal"),
    ("Deposit verified", "Settlement confirmed"),
    ("Condition verified", "Admin-gated check"),
    ("Registry checks", "7 checks, all UNVERIFIED at first"),
    ("Gated release", "Blocked until conditions pass"),
]
line_y = 3.35
rect(s, 1.15, line_y - 0.015, 11.05, 0.03, fill=BORDER, line=None, shape=MSO_SHAPE.RECTANGLE)
n = len(steps)
span = 11.0
start = 1.15
for i, (t, b) in enumerate(steps):
    cxc = start + (i + 0.5) * (span / n)
    d = 0.5
    oval_outline(s, cxc - d / 2, line_y - d / 2, d, d, EMERALD if i < n - 1 else GOLD, 2.0)
    text(s, cxc - d / 2, line_y - 0.19, d, 0.4, [(str(i + 1), 15, TEXT, True)], align=PP_ALIGN.CENTER)
    tx = cxc - 1.1
    text(s, tx, line_y + 0.5, 2.2, 0.5, [(t, 14, GOLD, True)], align=PP_ALIGN.CENTER)
    text(s, tx, line_y + 1.02, 2.2, 1.0, [(b, 11.5, MUTED, False)], align=PP_ALIGN.CENTER, line=1.15)
text(s, 0.9, 6.25, 11.6, 0.9,
     [("The escrow ledger is real, persisted and admin-gated. Payment checkout (Stripe / Razorpay) "
       "is integration-ready and currently runs on labelled mock keys pending live credentials.",
       12, FAINT, False)], line=1.2)

# =========================================================================
# Slide 6 — KPI row: what is built
# =========================================================================
s = slide()
header(s, "What is actually built",
       "Every figure traces to the codebase (openapi.json, the test suite, the nav).")
kpis = [
    ("145", "API endpoints"),
    ("292", "backend tests"),
    ("15", "product screens"),
    ("5", "market hubs \u00b7 \u20b9 \u062f.\u0625 \u00a3 $ S$"),
]
kx, kw, kgap = 0.9, 2.78, 0.28
for i, (num, lab) in enumerate(kpis):
    x = kx + i * (kw + kgap)
    rect(s, x, 2.05, kw, 3.4, adj=0.05)
    text(s, x + 0.2, 2.45, kw - 0.4, 1.4, [(num, 60, GOLD, True)], align=PP_ALIGN.CENTER)
    text(s, x + 0.2, 4.05, kw - 0.4, 1.2, [(lab, 13.5, TEXT, False)], align=PP_ALIGN.CENTER, line=1.15)
text(s, 0.9, 5.75, 11.6, 0.6,
     [("Plus 29 frontend unit tests and an end-to-end browser suite \u2014 all green on the current build.",
       12.5, FAINT, False)], align=PP_ALIGN.CENTER)

# =========================================================================
# Slide 7 — 2x2 trust primitives
# =========================================================================
s = slide()
header(s, "Trust primitives live in the product, not the pitch",
       "Shipped and reachable in the running app today.")
quads = [
    ("Consent-only intake",
     "The owner pushes a file; source / robots / batch guards run before anything is written. "
     "Provenance, dedupe and a pending-review queue. Scraping-forbidden portals are blocklisted."),
    ("Privacy self-service",
     "Export your data. Request, cancel or execute account deletion \u2014 self-serve, audited."),
    ("Trust & Safety desk",
     "A paralegal verification queue: upload deed, audit badge, and a per-property certificate."),
    ("Tenancy & object access",
     "Workspace isolation plus role-based and object-level access checks across surfaces."),
]
qw, qh = 5.6, 2.15
positions = [(0.9, 2.05), (6.85, 2.05), (0.9, 4.35), (6.85, 4.35)]
for (t, b), (x, y) in zip(quads, positions):
    rect(s, x, y, qw, qh, adj=0.04)
    tf = box(s, x + 0.3, y + 0.22, qw - 0.6, qh - 0.4)
    para(tf, [(t, 15.5, EMERALD, True)], first=True)
    para(tf, [(b, 12, TEXT, False)], space_before=8, line=1.2)

# =========================================================================
# Slide 8 — Closing: honest status + the ask
# =========================================================================
s = slide(BG_DARK)
text(s, 0.9, 0.72, 11.6, 0.8, [("Launch-ready core, honest about the edges", 28, TEXT, True)])
lx, rx, cw2 = 0.9, 6.85, 5.55
text(s, lx, 1.9, cw2, 0.5, [("Shipping & tested", 16, EMERALD, True)])
ship = ["Full product surface (145 endpoints)", "AI provenance & honesty guards",
        "Escrow ledger logic & gates", "Consent-only inventory intake",
        "Privacy self-service", "India all-in-cost + cross-border FX ranking"]
tf = box(s, lx, 2.5, cw2, 3.4)
for i, x in enumerate(ship):
    para(tf, [("\u2713  ", 13, EMERALD, True), (x, 13, TEXT, False)], first=(i == 0), space_before=0 if i == 0 else 9)
text(s, rx, 1.9, cw2, 0.5, [("Integration-ready, awaiting input", 16, GOLD, True)])
pend = ["Live payment keys (Stripe / Razorpay)", "Funded AI \u2014 Novita wired, blocked on account balance",
        "Embeddings + pgvector to enable RAG", "A registry / KYC data source",
        "RERA / legal sign-off on escrow", "Managed production infrastructure"]
tf = box(s, rx, 2.5, cw2, 3.4)
for i, x in enumerate(pend):
    para(tf, [("\u25cb  ", 13, GOLD, True), (x, 13, TEXT, False)], first=(i == 0), space_before=0 if i == 0 else 9)
rect(s, 0.9, 6.15, 11.5, 0.95, fill=CARD, line=RGBColor(0x2B, 0x5A, 0x4A), adj=0.08)
text(s, 1.25, 6.28, 10.9, 0.7,
     [("The ask:  ", 15, GOLD, True),
      ("three pilot brokerages and one licensed inventory-feed partner to convert pilots into paid contracts.",
       15, TEXT, False)], anchor=MSO_ANCHOR.MIDDLE, line=1.15)

out = r"g:\app\property\Teyrano_Pitch_Deck.pptx"
prs.save(out)
print("SAVED", out, "slides=", len(prs.slides._sldIdLst))
