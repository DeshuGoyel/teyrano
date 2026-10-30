import os
import re
import sys

def main():
    print("Reading extracted bundle files...")
    with open(r"G:\app\property\bundle_extracted\Teyrano_App.html", "r", encoding="utf-8", errors="ignore") as f:
        app_html = f.read()

    with open(r"G:\app\property\bundle_extracted\Teyrano_Labs.html", "r", encoding="utf-8", errors="ignore") as f:
        labs_html = f.read()

    with open(r"G:\app\property\bundle_extracted\Teyrano_Strategy_Income_Model.html", "r", encoding="utf-8", errors="ignore") as f:
        strategy_html = f.read()

    with open(r"G:\app\property\bundle_extracted\Teyrano_Founding50.html", "r", encoding="utf-8", errors="ignore") as f:
        founding50_html = f.read()

    with open(r"G:\app\property\bundle_extracted\Teyrano_Playbook.html", "r", encoding="utf-8", errors="ignore") as f:
        playbook_html = f.read()

    with open(r"G:\app\property\bundle_extracted\Teyrano_Launch_Ops_SEO.html", "r", encoding="utf-8", errors="ignore") as f:
        launch_ops_html = f.read()

    with open(r"G:\app\property\bundle_extracted\Teyrano_Validation_Kit.html", "r", encoding="utf-8", errors="ignore") as f:
        validation_kit_html = f.read()

    # 1. Extract Labs CSS snippet
    # Find the CSS classes in Labs that aren't in App
    labs_css_match = re.search(r'<style>(.*?)</style>', labs_html, re.DOTALL)
    labs_css = labs_css_match.group(1) if labs_css_match else ""

    # Specifically get the Labs CSS rules (classes: .cats, .cat, .hcats, .tot, .favband, .tour, .rooms, .rbars, .wlrow, .mem, .vote, .note, .cover, .steps-run, .inst, .slot, .busy, etc.)
    labs_css_extra = """
/* === TEYRANO LABS STYLES === */
.favband{display:flex;align-items:center;gap:10px;background:#fff8eb;border:1px solid #fde2b4;padding:12px 16px;border-radius:12px;margin-bottom:16px;font-size:14px;color:var(--ink)}
.favband span b{font-weight:700}
.cats{display:flex;gap:8px;overflow-x:auto;padding:8px 0 12px;scrollbar-width:none}
.cats::-webkit-scrollbar{display:none}
.cat{display:flex;align-items:center;gap:6px;padding:6px 14px;border:1px solid var(--line);border-radius:999px;background:var(--surface);font-size:13.5px;font-weight:600;white-space:nowrap;cursor:pointer;transition:.15s;flex-shrink:0}
.cat:hover{border-color:var(--ink2)}
.cat.on{background:var(--brand);color:#fff;border-color:var(--brand)}
.hcats{margin-top:14px;justify-content:flex-start}
.tot{color:var(--brand);font-weight:800}
.tour h4{margin:18px 0 8px;font-size:15px;font-weight:700}
.rooms{display:flex;gap:6px;overflow-x:auto;padding-bottom:10px;position:sticky;top:0;background:var(--surface);z-index:10;padding-top:4px}
.rbars>div{display:flex;align-items:center;gap:10px;font-size:13px;margin-bottom:6px}
.rbars span:first-child{width:110px;color:var(--ink2)}
.rbars i{flex:1;height:6px;background:var(--surface2);border-radius:999px;overflow:hidden;position:relative}
.rbars i b{display:block;height:100%;background:var(--brand);border-radius:999px}
.wlrow{display:flex;gap:14px;align-items:center;padding:12px 0;border-bottom:1px solid var(--line)}
.wlrow:last-child{border-bottom:none}
.wlrow img{width:88px;height:64px;border-radius:10px;object-fit:cover;cursor:pointer;flex-shrink:0}
.mem{display:flex;align-items:center}
.mem span{display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:999px;color:#fff;font-size:11px;font-weight:700;margin-left:-6px;border:2px solid var(--surface)}
.mem span:first-child{margin-left:0}
.vote{display:inline-flex;border:1px solid var(--line);border-radius:999px;overflow:hidden}
.vote button{padding:3px 10px;font-size:12px;font-weight:700;border:none;background:var(--surface);cursor:pointer}
.vote button:hover{background:var(--surface2)}
.vote button.on{background:var(--brand-soft);color:var(--brand)}
.note{font-size:12px;background:var(--surface2);padding:4px 8px;border-radius:6px;margin-top:4px;color:var(--ink2);display:inline-block}
.steps-run{display:flex;flex-direction:column;gap:8px}
.steps-run>div{display:flex;align-items:center;gap:10px;font-size:13px;color:var(--mute)}
.steps-run>div.ok{color:var(--ink)}
.steps-run>div.ok i{color:var(--ok);font-weight:800}
.inst{background:#e3f0eb;color:#0f5c48;border-radius:6px;padding:2px 6px;font-size:11.5px;font-weight:700}
"""

    # Inject CSS before </style>
    merged_html = app_html.replace('</style>', labs_css_extra + '\n</style>', 1)

    # 2. Extract Labs Code
    labs_code_match = re.search(r'/\*\s*={3,}\s*LABS PACKS\s*={3,}\s*\*/(.*?)(?=/\*\s*={3,}|\Z)', labs_html, re.DOTALL)
    labs_code = labs_code_match.group(1) if labs_code_match else ""

    # 3. Replace card(l) in app_html with Labs card(l)
    labs_card_match = re.search(r'function card\(l\)\{.*?\n\}', labs_html, re.DOTALL)
    if labs_card_match:
        app_card_match = re.search(r'function card\(l\)\{.*?\n\}', merged_html, re.DOTALL)
        if app_card_match:
            merged_html = merged_html.replace(app_card_match.group(0), labs_card_match.group(0), 1)
            print("Replaced card() with Labs version")

    # 4. Replace results() in app_html with Labs results()
    labs_results_match = re.search(r'function results\(\)\{.*?\n\}', labs_html, re.DOTALL)
    if labs_results_match:
        app_results_match = re.search(r'function results\(\)\{.*?\n\}', merged_html, re.DOTALL)
        if app_results_match:
            merged_html = merged_html.replace(app_results_match.group(0), labs_results_match.group(0), 1)
            print("Replaced results() with Labs version")

    # 5. Replace pageSearch() in app_html with Labs pageSearch()
    labs_page_search_match = re.search(r'function pageSearch\(params\)\{.*?\n\}', labs_html, re.DOTALL)
    if labs_page_search_match:
        app_page_search_match = re.search(r'function pageSearch\(params\)\{.*?\n\}', merged_html, re.DOTALL)
        if app_page_search_match:
            merged_html = merged_html.replace(app_page_search_match.group(0), labs_page_search_match.group(0), 1)
            print("Replaced pageSearch() with Labs version")

    # 6. Enhance pageHome with Labs categories and "I'm flexible" button
    labs_page_home_match = re.search(r'function pageHome\(\)\{.*?\n\}', labs_html, re.DOTALL)
    if labs_page_home_match:
        app_page_home_match = re.search(r'function pageHome\(\)\{.*?\n\}', merged_html, re.DOTALL)
        if app_page_home_match:
            merged_html = merged_html.replace(app_page_home_match.group(0), labs_page_home_match.group(0), 1)
            print("Replaced pageHome() with Labs version")

    # 7. In pageListing: Add buyer favourite banner, photo tour button, building reviews section, and stay cost
    # Let's inspect where photo tour & bldHTML can be called inside pageListing
    # In Labs pageListing, notice how it includes photoTour button and bldHTML(l)
    labs_page_listing_match = re.search(r'function pageListing\(id\)\{.*?\n\}', labs_html, re.DOTALL)
    if labs_page_listing_match:
        # Check if App pageListing has 3D twin & AR preview buttons:
        # In App: open3D(l), openAR(l)
        # In Labs: photoTour(id), bldHTML(l), stayCost(l)
        # Let's see: we can keep open3D and openAR from App and also include photoTour, bldHTML, stayCost!
        print("Labs pageListing found")

    # 8. Companion page renderers
    # Helper to strip full document tags and keep clean container
    def clean_companion(html_doc, title, subtitle):
        # Extract body
        m = re.search(r'<body[^>]*>(.*?)</body>', html_doc, re.DOTALL)
        b = m.group(1) if m else html_doc
        # Remove any full-page headers/footers in the companion so it fits nicely inside Teyrano shell
        b = re.sub(r'<script[^>]*>.*?</script>', '', b, flags=re.DOTALL)
        return f"""
<div class="wrap sect" style="max-width:1200px;margin:24px auto;padding:0 20px">
  <div style="margin-bottom:24px">
    <div class="kick">Teyrano Ecosystem</div>
    <h1 class="serif" style="font-size:38px;line-height:1.2;margin:6px 0 10px">{title}</h1>
    <p class="herolead" style="font-size:16px;color:var(--ink2)">{subtitle}</p>
  </div>
  <div class="companion-body" style="background:var(--surface);padding:32px;border-radius:16px;border:1px solid var(--line);box-shadow:0 2px 12px rgba(0,0,0,0.03)">
    {b}
  </div>
</div>
"""

    strategy_rendered = clean_companion(strategy_html, "Strategy, Research & Income Model", "Competitor breakdowns, 8 revenue engines, and interactive financial model.")
    playbook_rendered = clean_companion(playbook_html, "0 → 1 Execution Playbook", "Corridor launch strategy, Airbnb comparison, 12-week roadmap & go/no-go gates.")
    launch_ops_rendered = clean_companion(launch_ops_html, "Launch Operations & SEO Architecture", "Legal entity setup, trademark filings, payment infrastructure & programmatic SEO.")
    val_kit_rendered = clean_companion(validation_kit_html, "Agent Validation & Outreach Kit", "Multi-lingual phone/WhatsApp scripts, 15-minute demo flow & scoring rubrics.")
    founding50_rendered = clean_companion(founding50_html, "Founding 50 Agents Recruitment", "Exclusive founding cohort for Mumbai, Bengaluru and Dubai premier brokers.")

    companion_js = f"""
/* ================= TEYRANO COMPANION PAGES ================= */
function pageStrategy() {{
  return header('') + `{strategy_rendered}` + footer();
}}

function pagePlaybook() {{
  return header('') + `{playbook_rendered}` + footer();
}}

function pageLaunchOps() {{
  return header('') + `{launch_ops_rendered}` + footer();
}}

function pageValidationKit() {{
  return header('') + `{val_kit_rendered}` + footer();
}}

function pageFounding50() {{
  return header('') + `{founding50_rendered}` + footer();
}}
"""

    # Add Labs JS and Companion JS right before /* ================= ROUTER ================= */
    router_idx = merged_html.find('/* ================= ROUTER ================= */')
    if router_idx != -1:
        merged_html = merged_html[:router_idx] + "\n/* ================= LABS PACKS ================= */\n" + labs_code + "\n" + companion_js + "\n" + merged_html[router_idx:]
        print("Injected Labs Packs and Companion JS before ROUTER")

    # Update ROUTER in merged_html to handle companion routes
    router_additions = """
 else if(parts[0]==='strategy')html=pageStrategy();
 else if(parts[0]==='playbook')html=pagePlaybook();
 else if(parts[0]==='launch-ops')html=pageLaunchOps();
 else if(parts[0]==='validation-kit')html=pageValidationKit();
 else if(parts[0]==='founding50')html=pageFounding50();
 else if(parts[0]==='labs'){labsGuide();return;}
"""
    merged_html = merged_html.replace("else if(parts[0]==='agent')html=pageAgent(parts[1]);", router_additions + " else if(parts[0]==='agent')html=pageAgent(parts[1]);")

    # In header(), add top nav links or buttons for Strategy, Founding 50, Playbook
    # Let's check header definition in merged_html
    header_find = 'class="citychip" href="#/map"'
    if header_find in merged_html:
        print("Found citychip in header/hero")

    # Save to G:\app\property\frontend\index.html
    out_path = r"G:\app\property\frontend\index.html"
    with open(out_path, "w", encoding="utf-8") as out:
        out.write(merged_html)

    print(f"Master unified HTML successfully written to {out_path} ({len(merged_html)} bytes)")

if __name__ == "__main__":
    main()
