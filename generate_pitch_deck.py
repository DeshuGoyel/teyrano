import sys
import os
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN
from pptx.enum.shapes import MSO_SHAPE

def create_pitch_deck():
    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)

    # Color Palette
    PRIMARY = RGBColor(14, 122, 85)     # #0E7A55 (Emerald Brand)
    DARK_TEXT = RGBColor(29, 31, 30)    # #1D1F1E (Dark Slate)
    MUTED_TEXT = RGBColor(92, 97, 93)   # #5C615D (Muted Grey)
    BG_CARD = RGBColor(247, 246, 243)   # #F7F6F3 (Soft Card Background)
    ACCENT_AMBER = RGBColor(154, 91, 0) # #9A5B00 (Amber Warning/Notice)
    WHITE = RGBColor(255, 255, 255)

    blank_layout = prs.slide_layouts[6]

    def add_header(slide, title_text, category_text="TEYRANO • INVESTOR PRESENTATION"):
        # Category Tracker
        cat_box = slide.shapes.add_textbox(Inches(0.8), Inches(0.5), Inches(11.7), Inches(0.4))
        tf_cat = cat_box.text_frame
        tf_cat.word_wrap = True
        p_cat = tf_cat.paragraphs[0]
        p_cat.text = category_text.upper()
        p_cat.font.size = Pt(10)
        p_cat.font.bold = True
        p_cat.font.color.rgb = PRIMARY

        # Title
        title_box = slide.shapes.add_textbox(Inches(0.8), Inches(0.8), Inches(11.7), Inches(0.8))
        tf_title = title_box.text_frame
        tf_title.word_wrap = True
        p_title = tf_title.paragraphs[0]
        p_title.text = title_text
        p_title.font.size = Pt(24)
        p_title.font.bold = True
        p_title.font.color.rgb = DARK_TEXT

    # =========================================================================
    # SLIDE 1: COVER
    # =========================================================================
    slide1 = prs.slides.add_slide(blank_layout)
    bg1 = slide1.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, Inches(13.333), Inches(7.5))
    bg1.fill.solid()
    bg1.fill.fore_color.rgb = RGBColor(247, 246, 243)
    bg1.line.color.rgb = RGBColor(232, 230, 225)

    # Main Brand Card
    card1 = slide1.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(1.5), Inches(1.2), Inches(10.333), Inches(5.1))
    card1.fill.solid()
    card1.fill.fore_color.rgb = WHITE
    card1.line.color.rgb = PRIMARY
    card1.line.width = Pt(2)

    tb = slide1.shapes.add_textbox(Inches(2.0), Inches(1.8), Inches(9.333), Inches(3.8))
    tf = tb.text_frame
    tf.word_wrap = True

    p0 = tf.paragraphs[0]
    p0.text = "TEYRANO"
    p0.font.size = Pt(44)
    p0.font.bold = True
    p0.font.color.rgb = PRIMARY

    p1 = tf.add_paragraph()
    p1.text = "Cross-Border Real Estate Trust & Escrow Platform"
    p1.font.size = Pt(22)
    p1.font.bold = True
    p1.font.color.rgb = DARK_TEXT
    p1.space_before = Pt(10)

    p2 = tf.add_paragraph()
    p2.text = "\"Buy a home anywhere. Know everything before you pay.\""
    p2.font.size = Pt(16)
    p2.font.italic = True
    p2.font.color.rgb = MUTED_TEXT
    p2.space_before = Pt(8)

    p3 = tf.add_paragraph()
    p3.text = "Pre-Seed Investment Deck • $500,000 Capital Raise • Launch Corridor: India ↔ UAE"
    p3.font.size = Pt(12)
    p3.font.bold = True
    p3.font.color.rgb = ACCENT_AMBER
    p3.space_before = Pt(36)

    # =========================================================================
    # SLIDE 2: THE PROBLEM
    # =========================================================================
    slide2 = prs.slides.add_slide(blank_layout)
    add_header(slide2, "The Problem: The $20B Cross-Border Trust Gap")

    cards_data = [
        ("1. Fake Titles & Disputed Deeds", "Cross-border buyers cannot physically inspect municipal land registries. Over 80% of overseas transactions are abandoned due to fear of hidden mortgages, family disputes, or forged title deeds."),
        ("2. The 'Biyana' (Advance) Scam", "Traditional buyers pay ₹5-10L (or AED 50k) token money directly to sellers. When legal defects emerge, sellers refuse to refund earnest deposits, resulting in massive buyer losses."),
        ("3. Broker Spam & Lead Poaching", "Portals like 99acres and Bayut sell one buyer inquiry to 10 competing brokers. Buyers get 50 spam calls while listing brokers have their exclusive clients poached."),
        ("4. Blind Statutory Outgoings", "Overseas buyers are blindsided by stamp duties, foreign buyer surcharges, and legal conveyancing costs (an unexpected 8-12% markup above list price).")
    ]

    for i, (title, desc) in enumerate(cards_data):
        col = i % 2
        row = i // 2
        x = Inches(0.8 + col * 5.9)
        y = Inches(1.8 + row * 2.5)

        box = slide2.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, x, y, Inches(5.6), Inches(2.2))
        box.fill.solid()
        box.fill.fore_color.rgb = BG_CARD
        box.line.color.rgb = RGBColor(232, 230, 225)

        tb = slide2.shapes.add_textbox(x + Inches(0.2), y + Inches(0.15), Inches(5.2), Inches(1.9))
        tf = tb.text_frame
        tf.word_wrap = True

        p = tf.paragraphs[0]
        p.text = title
        p.font.size = Pt(14)
        p.font.bold = True
        p.font.color.rgb = RGBColor(192, 58, 43)

        p_desc = tf.add_paragraph()
        p_desc.text = desc
        p_desc.font.size = Pt(11)
        p_desc.font.color.rgb = DARK_TEXT
        p_desc.space_before = Pt(6)

    # =========================================================================
    # SLIDE 3: THE SOLUTION
    # =========================================================================
    slide3 = prs.slides.add_slide(blank_layout)
    add_header(slide3, "The Solution: Teyrano Trust & Transaction Engine")

    sol_data = [
        ("Sourced 7-Check Trust Ledger", "No meaningless 'Verified' stickers. 7 verifiable government registry checks: Title Deed, Owner KYC Match, CERSAI Bank Lien, Municipal OC/CC, Broker RERA, Benchmark Price, and On-Site Survey."),
        ("Smart Milestone Escrow Vault", "Earnest deposit (Biyana) is locked in a licensed bank escrow partner vault. Released to seller ONLY when all legal checks pass. 100% refund guarantee on defect."),
        ("Zero Lead Poaching Guarantee", "Inquiries and binding digital offers route directly to the verified listing partner's CRM. Teyrano never sells leads to 3rd-party brokers, preserving agent trust."),
        ("True All-In Statutory Engine", "Select buyer nationality (NRI Indian, UAE Resident, UK Citizen) to dynamically see exact stamp duty, legal conveyancing, TDS (1% 194-IA), and live currency conversion.")
    ]

    for i, (title, desc) in enumerate(sol_data):
        col = i % 2
        row = i // 2
        x = Inches(0.8 + col * 5.9)
        y = Inches(1.8 + row * 2.5)

        box = slide3.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, x, y, Inches(5.6), Inches(2.2))
        box.fill.solid()
        box.fill.fore_color.rgb = RGBColor(229, 243, 236)
        box.line.color.rgb = RGBColor(175, 213, 198)

        tb = slide3.shapes.add_textbox(x + Inches(0.2), y + Inches(0.15), Inches(5.2), Inches(1.9))
        tf = tb.text_frame
        tf.word_wrap = True

        p = tf.paragraphs[0]
        p.text = title
        p.font.size = Pt(14)
        p.font.bold = True
        p.font.color.rgb = PRIMARY

        p_desc = tf.add_paragraph()
        p_desc.text = desc
        p_desc.font.size = Pt(11)
        p_desc.font.color.rgb = DARK_TEXT
        p_desc.space_before = Pt(6)

    # =========================================================================
    # SLIDE 4: PRODUCT ARCHITECTURE & LIVE TRACTION
    # =========================================================================
    slide4 = prs.slides.add_slide(blank_layout)
    add_header(slide4, "Product in Action: Built & Architecturally Verified")

    prod_cols = [
        ("Public Buyer Experience", [
            "Verified Property Catalogue (Dubai, Mumbai, BLR)",
            "7-Check Transparency Modal with source dates",
            "Side-by-Side All-In Comparison Desk",
            "Rent-vs-Buy Compound Wealth Calculator",
            "100% Mobile Responsive at 360px & 390px"
        ]),
        ("Role-Based Portals", [
            "Buyer Portal: Shortlists, Digital Offers & Escrow",
            "Broker CRM: Brokket-style Fast Intake + Kanban",
            "Direct Owner Desk: Zero-fee first 5 listings",
            "Admin Governance: Moderation & Audit Desk",
            "Single-click demo login & seamless switcher"
        ]),
        ("Enterprise Backend & APIs", [
            "168 OpenAPI Endpoints (FastAPI + SQLAlchemy)",
            "Single Clean Alembic Head (025_conveyance)",
            "420/420 Pytest Suite & 78 Vitest Suites Green",
            "Zero Design Audit Findings & Zero SEO Failures",
            "Automated audit logging with zero secret leaks"
        ])
    ]

    for i, (title, items) in enumerate(prod_cols):
        x = Inches(0.8 + i * 3.9)
        box = slide4.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, x, Inches(1.8), Inches(3.7), Inches(5.0))
        box.fill.solid()
        box.fill.fore_color.rgb = WHITE
        box.line.color.rgb = RGBColor(232, 230, 225)

        tb = slide4.shapes.add_textbox(x + Inches(0.15), Inches(2.0), Inches(3.4), Inches(4.6))
        tf = tb.text_frame
        tf.word_wrap = True
        p = tf.paragraphs[0]
        p.text = title
        p.font.size = Pt(14)
        p.font.bold = True
        p.font.color.rgb = PRIMARY

        for item in items:
            pi = tf.add_paragraph()
            pi.text = "• " + item
            pi.font.size = Pt(10.5)
            pi.font.color.rgb = DARK_TEXT
            pi.space_before = Pt(8)

    # =========================================================================
    # SLIDE 5: MARKET OPPORTUNITY (TAM)
    # =========================================================================
    slide5 = prs.slides.add_slide(blank_layout)
    add_header(slide5, "Market Opportunity: $400B Global TAM • $20B Corridor")

    mkt_stats = [
        ("$400B+", "Global Cross-Border Real Estate", "Annual international residential transactions across GCC, Europe, US, and Asia."),
        ("$20B+", "Launch Corridor SOM (India ↔ UAE)", "Annual cross-border residential transactions between Indian HNIs and UAE NRIs."),
        ("$4.5B+", "Indian Buying in Dubai (Annual)", "Indians are consistently the #1 or #2 foreign buying demographic in UAE property."),
        ("35 Lakh+", "Gulf NRIs Targeting India Property", "Indian diaspora in the UAE/GCC remits and invests $15B+ annually in Indian real estate.")
    ]

    for i, (stat, title, sub) in enumerate(mkt_stats):
        col = i % 2
        row = i // 2
        x = Inches(0.8 + col * 5.9)
        y = Inches(1.8 + row * 2.5)

        box = slide5.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, x, y, Inches(5.6), Inches(2.2))
        box.fill.solid()
        box.fill.fore_color.rgb = BG_CARD
        box.line.color.rgb = PRIMARY
        box.line.width = Pt(1.5)

        tb = slide5.shapes.add_textbox(x + Inches(0.2), y + Inches(0.15), Inches(5.2), Inches(1.9))
        tf = tb.text_frame
        tf.word_wrap = True

        p = tf.paragraphs[0]
        p.text = stat
        p.font.size = Pt(28)
        p.font.bold = True
        p.font.color.rgb = PRIMARY

        p_t = tf.add_paragraph()
        p_t.text = title
        p_t.font.size = Pt(12)
        p_t.font.bold = True
        p_t.font.color.rgb = DARK_TEXT
        p_t.space_before = Pt(4)

        p_s = tf.add_paragraph()
        p_s.text = sub
        p_s.font.size = Pt(10.5)
        p_s.font.color.rgb = MUTED_TEXT
        p_s.space_before = Pt(4)

    # =========================================================================
    # SLIDE 6: BUSINESS MODEL & REVENUE
    # =========================================================================
    slide6 = prs.slides.add_slide(blank_layout)
    add_header(slide6, "Business Model: High-Take-Rate Transaction Revenue")

    rev_streams = [
        ("0.75% Escrow Deal Fee", "Earned on successful deal closing through licensed partner escrow vault. Average ticket size ₹2.5 Cr = ₹1.87 Lakh ($2,250) per transaction."),
        ("Legal Title Conveyancing (₹35k)", "Paid directly by cross-border buyers for official 30-year advocate-signed title audits, CERSAI checks, and municipal verification reports."),
        ("Broker CRM SaaS (₹4,999/mo)", "After first 5 free pilot listings, brokerages pay a monthly seat subscription for unlimited inventory, leads pipeline, and AI tools."),
        ("Sponsored Bid Placements (₹5k)", "Non-refundable top-of-feed promotional placement. Trust scores remain 100% independent.")
    ]

    for i, (title, desc) in enumerate(rev_streams):
        col = i % 2
        row = i // 2
        x = Inches(0.8 + col * 5.9)
        y = Inches(1.8 + row * 2.5)

        box = slide6.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, x, y, Inches(5.6), Inches(2.2))
        box.fill.solid()
        box.fill.fore_color.rgb = WHITE
        box.line.color.rgb = RGBColor(232, 230, 225)

        tb = slide6.shapes.add_textbox(x + Inches(0.2), y + Inches(0.15), Inches(5.2), Inches(1.9))
        tf = tb.text_frame
        tf.word_wrap = True

        p = tf.paragraphs[0]
        p.text = title
        p.font.size = Pt(15)
        p.font.bold = True
        p.font.color.rgb = PRIMARY

        p_desc = tf.add_paragraph()
        p_desc.text = desc
        p_desc.font.size = Pt(11)
        p_desc.font.color.rgb = DARK_TEXT
        p_desc.space_before = Pt(6)

    # =========================================================================
    # SLIDE 7: COMPETITIVE MOAT
    # =========================================================================
    slide7 = prs.slides.add_slide(blank_layout)
    add_header(slide7, "Competitive Moat: Why Giants Cannot Easily Copy")

    moats = [
        ("vs. 99acres / MagicBricks", "They are domestic ad boards locked in selling leads to 10 brokers. They cannot enforce escrow without destroying their core lead-generation business."),
        ("vs. Bayut / PropertyFinder", "Dominated by broker duplicate 'ghost listings' and spam WhatsApp calls. Teyrano's single-verified inventory eliminates ghost ads."),
        ("vs. Zillow / Redfin", "Domestic US/Canada MLS-dependent portals. They have zero legal, title, or currency rails to operate in India or Dubai."),
        ("The Teyrano Moat", "The Sourced 7-Check Trust Ledger + Licensed Milestone Escrow Vault + Anti-Poaching Direct Lead Routing creates unmatched stakeholder trust.")
    ]

    for i, (title, desc) in enumerate(moats):
        col = i % 2
        row = i // 2
        x = Inches(0.8 + col * 5.9)
        y = Inches(1.8 + row * 2.5)

        box = slide7.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, x, y, Inches(5.6), Inches(2.2))
        box.fill.solid()
        box.fill.fore_color.rgb = BG_CARD
        box.line.color.rgb = RGBColor(232, 230, 225)

        tb = slide7.shapes.add_textbox(x + Inches(0.2), y + Inches(0.15), Inches(5.2), Inches(1.9))
        tf = tb.text_frame
        tf.word_wrap = True

        p = tf.paragraphs[0]
        p.text = title
        p.font.size = Pt(14)
        p.font.bold = True
        p.font.color.rgb = ACCENT_AMBER if "Moat" in title else DARK_TEXT

        p_desc = tf.add_paragraph()
        p_desc.text = desc
        p_desc.font.size = Pt(11)
        p_desc.font.color.rgb = DARK_TEXT
        p_desc.space_before = Pt(6)

    # =========================================================================
    # SLIDE 8: GO-TO-MARKET (GTM)
    # =========================================================================
    slide8 = prs.slides.add_slide(blank_layout)
    add_header(slide8, "Go-To-Market Strategy: Corridor Activation")

    gtm_steps = [
        ("Phase 1: Supply Intake (First 5 Free)", "Partner with top 50 verified RERA/DLD brokerages in Dubai & Mumbai. Offer zero-fee pilot listings with guaranteed anti-poaching lead protection to seed exclusive inventory."),
        ("Phase 2: NRI Buyer Activation", "Performance digital marketing targeting 35 Lakh Gulf Indians in Dubai, Abu Dhabi & Doha seeking secure ancestral/tier-1 investments with 100% escrow protection."),
        ("Phase 3: Institutional Channels", "Formalize partnerships with licensed escrow banks (Castler / Trustee Banks), conveyancing law firms, and NRI tax wealth management firms."),
        ("Phase 4: Corridor Expansion", "Expand verified trust ledger from India ↔ UAE into UAE ↔ UK (London Prime) and US ↔ India NRI corridors.")
    ]

    for i, (title, desc) in enumerate(gtm_steps):
        col = i % 2
        row = i // 2
        x = Inches(0.8 + col * 5.9)
        y = Inches(1.8 + row * 2.5)

        box = slide8.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, x, y, Inches(5.6), Inches(2.2))
        box.fill.solid()
        box.fill.fore_color.rgb = WHITE
        box.line.color.rgb = RGBColor(232, 230, 225)

        tb = slide8.shapes.add_textbox(x + Inches(0.2), y + Inches(0.15), Inches(5.2), Inches(1.9))
        tf = tb.text_frame
        tf.word_wrap = True

        p = tf.paragraphs[0]
        p.text = title
        p.font.size = Pt(14)
        p.font.bold = True
        p.font.color.rgb = PRIMARY

        p_desc = tf.add_paragraph()
        p_desc.text = desc
        p_desc.font.size = Pt(11)
        p_desc.font.color.rgb = DARK_TEXT
        p_desc.space_before = Pt(6)

    # =========================================================================
    # SLIDE 9: FINANCIAL PROJECTIONS (YEAR 1 - 3)
    # =========================================================================
    slide9 = prs.slides.add_slide(blank_layout)
    add_header(slide9, "Financial Projections: Scalable Asset-Light Model")

    years_data = [
        ("YEAR 1 (Corridor Proof)", [
            "Closed Deals: 80 transactions",
            "Title Audits: 400 reports",
            "Active Brokers: 120 brokers",
            "Gross Revenue: ₹3.77 Cr ($450K)",
            "Net EBITDA: ₹2.00 Cr ($240K)",
            "Net Margin: ~53%"
        ]),
        ("YEAR 2 (Corridor Scale)", [
            "Closed Deals: 350 transactions",
            "Title Audits: 1,800 reports",
            "Active Brokers: 450 brokers",
            "Gross Revenue: ₹14.50 Cr ($1.7M)",
            "Net EBITDA: ₹8.70 Cr ($1.0M)",
            "Net Margin: ~60%"
        ]),
        ("YEAR 3 (Multi-Corridor)", [
            "Closed Deals: 1,200 transactions",
            "Title Audits: 6,000 reports",
            "Active Brokers: 1,500 brokers",
            "Gross Revenue: ₹48.00 Cr ($5.8M)",
            "Net EBITDA: ₹31.20 Cr ($3.7M)",
            "Net Margin: ~65%"
        ])
    ]

    for i, (title, points) in enumerate(years_data):
        x = Inches(0.8 + i * 3.9)
        box = slide9.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, x, Inches(1.8), Inches(3.7), Inches(5.0))
        box.fill.solid()
        box.fill.fore_color.rgb = WHITE
        box.line.color.rgb = PRIMARY if i == 0 else RGBColor(232, 230, 225)
        box.line.width = Pt(2 if i == 0 else 1)

        tb = slide9.shapes.add_textbox(x + Inches(0.15), Inches(2.0), Inches(3.4), Inches(4.6))
        tf = tb.text_frame
        tf.word_wrap = True
        p = tf.paragraphs[0]
        p.text = title
        p.font.size = Pt(14)
        p.font.bold = True
        p.font.color.rgb = PRIMARY

        for pt in points:
            pi = tf.add_paragraph()
            pi.text = pt
            pi.font.size = Pt(11)
            pi.font.color.rgb = DARK_TEXT
            pi.space_before = Pt(10)

    # =========================================================================
    # SLIDE 10: THE ASK & CAPITAL ALLOCATION
    # =========================================================================
    slide10 = prs.slides.add_slide(blank_layout)
    add_header(slide10, "The Ask: $500,000 Pre-Seed Capital Raise")

    # Left Card: The Offering
    box_l = slide10.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8), Inches(1.8), Inches(5.6), Inches(5.0))
    box_l.fill.solid()
    box_l.fill.fore_color.rgb = RGBColor(229, 243, 236)
    box_l.line.color.rgb = PRIMARY
    box_l.line.width = Pt(2)

    tb_l = slide10.shapes.add_textbox(Inches(1.0), Inches(2.1), Inches(5.2), Inches(4.4))
    tf_l = tb_l.text_frame
    tf_l.word_wrap = True

    p = tf_l.paragraphs[0]
    p.text = "Investment Highlights"
    p.font.size = Pt(18)
    p.font.bold = True
    p.font.color.rgb = PRIMARY

    highlights = [
        "Raising: $500,000 (₹4.15 Crore)",
        "Structure: SAFE / Priced Equity (12% - 15%)",
        "Target Milestones (18 Months):",
        "• 150+ closed cross-border transactions",
        "• ₹5 Crore+ in ARR run-rate",
        "• Fully integrated banking escrow in UAE & India",
        "• Prepared for Series A expansion into UK"
    ]
    for h in highlights:
        pi = tf_l.add_paragraph()
        pi.text = h
        pi.font.size = Pt(12)
        pi.font.bold = True if ":" in h and "•" not in h else False
        pi.font.color.rgb = DARK_TEXT
        pi.space_before = Pt(8)

    # Right Card: Use of Funds
    box_r = slide10.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(6.8), Inches(1.8), Inches(5.7), Inches(5.0))
    box_r.fill.solid()
    box_r.fill.fore_color.rgb = WHITE
    box_r.line.color.rgb = RGBColor(232, 230, 225)

    tb_r = slide10.shapes.add_textbox(Inches(7.0), Inches(2.1), Inches(5.3), Inches(4.4))
    tf_r = tb_r.text_frame
    tf_r.word_wrap = True

    p_r = tf_r.paragraphs[0]
    p_r.text = "Capital Allocation"
    p_r.font.size = Pt(18)
    p_r.font.bold = True
    p_r.font.color.rgb = DARK_TEXT

    allocs = [
        ("40% • NRI Buyer Acquisition & Corridor Marketing", "Targeted expat campaigns in Dubai/Abu Dhabi, diaspora investor events, and high-conversion content."),
        ("30% • Licensed Escrow Banking & Legal Ops", "Integration with trustee banking partners, legal empanelled advocate networks, and compliance audits."),
        ("30% • Product Engineering & Growth", "Mobile app build, automated title registry cross-checks, and enterprise broker CRM tooling.")
    ]
    for title, desc in allocs:
        pi1 = tf_r.add_paragraph()
        pi1.text = title
        pi1.font.size = Pt(12)
        pi1.font.bold = True
        pi1.font.color.rgb = PRIMARY
        pi1.space_before = Pt(12)

        pi2 = tf_r.add_paragraph()
        pi2.text = desc
        pi2.font.size = Pt(10.5)
        pi2.font.color.rgb = MUTED_TEXT
        pi2.space_before = Pt(2)

    # Save presentation
    output_path = os.path.abspath("Teyrano_Investor_Pitch_Deck.pptx")
    prs.save(output_path)
    print(f"SUCCESS: PowerPoint pitch deck saved at {output_path}")

if __name__ == "__main__":
    create_pitch_deck()
