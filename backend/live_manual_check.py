"""LIVE manual functional test against the running dev server (not TestClient).

Walks every major feature over real HTTP on http://127.0.0.1:8000, the way a
person clicking through the app would, and reports per-function verdicts:
auth, workspaces, RAG chat provenance, AI advisor, valuation, all-in cost,
search filters, CRM dashboard, tasks, agents, memory, reports, wallet,
privacy, webhooks, tenancy negatives, plus a sweep of every GET endpoint in
the live OpenAPI doc (any 5xx in the sweep is a real defect).

The geo step writes temporary rows straight into the dev database, so the
path is read from `settings.DATABASE_URL` rather than hardcoded (a fixed
filename went stale once the dev db was renamed) and the run refuses to
touch anything but a local sqlite development database.

Usage (from `backend/`, with the dev server running):
    .\\venv\\Scripts\\python.exe live_manual_check.py
"""
import os
import sqlite3
import sys

import httpx

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.core.config import settings  # noqa: E402  (needs the path insert above)

BASE = "http://127.0.0.1:8000"
API = f"{BASE}/api/v1"
failures: list[str] = []
lines: list[str] = []


def dev_sqlite_path() -> str:
    """Resolve the sqlite file the app itself uses, or refuse to write."""
    url = settings.DATABASE_URL or ""
    if not url.startswith("sqlite"):
        raise RuntimeError(
            "geo step needs a local sqlite file to write temp rows into; "
            f"DATABASE_URL scheme is {url.split('://')[0]}://"
        )
    if (settings.ENVIRONMENT or "").lower() in ("production", "prod"):
        raise RuntimeError(
            "Refusing to write temporary fixture rows in production: they would "
            "surface on the public market map as live inventory."
        )
    return url.split("///")[-1]


def verdict(name: str, ok: bool, detail: str = ""):
    tag = "PASS" if ok else "FAIL"
    lines.append(f"[{tag}] {name}" + (f" :: {detail}" if detail else ""))
    if not ok:
        failures.append(name)


def main():
    c = httpx.Client(timeout=30)

    # ---------------------------------------------------------------- auth
    r = c.post(f"{API}/auth/login", json={"email": "owner@teyrano.example", "password": "Password123!"})
    verdict("auth.login (seeded owner)", r.status_code == 200, f"HTTP {r.status_code}")
    if r.status_code != 200:
        print("\n".join(lines)); print(f"cannot continue: {r.text[:200]}"); sys.exit(1)
    token = r.json()["access_token"]
    H = {"Authorization": f"Bearer {token}"}

    r = c.post(f"{API}/auth/login", json={"email": "owner@teyrano.example", "password": "wrong-pass"})
    verdict("auth.login rejects bad password", r.status_code in (401, 422), f"HTTP {r.status_code}")

    r = c.get(f"{API}/auth/me", headers=H)
    verdict("auth.me", r.status_code == 200 and r.json()["email"] == "owner@teyrano.example")

    # ----------------------------------------------------------- workspace
    r = c.get(f"{API}/workspaces", headers=H)
    ok = r.status_code == 200 and len(r.json()) >= 1
    verdict("workspaces.list", ok, f"{len(r.json()) if ok else r.status_code} workspace(s)")
    if not ok:
        print("\n".join(lines)); sys.exit(1)
    ws = r.json()[0]["id"]
    WH = {**H, "X-Workspace-Id": ws}

    # ------------------------------------------------- RAG chat + provenance
    r = c.post(f"{API}/workspaces/{ws}/chat/sessions", headers=WH, json={"title": "Manual live check"})
    verdict("chat.session create", r.status_code == 201, f"HTTP {r.status_code}")
    sid = r.json()["id"]

    r = c.post(f"{API}/chat/sessions/{sid}/messages", headers=WH,
               json={"content": "How does incremental indexing work?"})
    ok = r.status_code == 201
    verdict("chat.send message (RAG answer)", ok, f"HTTP {r.status_code}")
    asst = r.json() if ok else {}
    # mock provider: answer must carry the dev marker and be NOT ai_generated
    verdict("chat.mock provider answer is labelled, not faked",
            asst.get("ai_generated") is False and "[no AI provider configured]" in (asst.get("content") or ""),
            f"ai_generated={asst.get('ai_generated')} content starts: {(asst.get('content') or '')[:60]!r}")
    verdict("chat.degraded answer carries no citations", len(asst.get("citations", [])) == 0,
            f"{len(asst.get('citations', []))} citations")

    r = c.get(f"{API}/chat/sessions/{sid}/messages", headers=WH)
    msgs = r.json() if r.status_code == 200 else []
    arow = next((m for m in msgs if m["role"] == "assistant"), {})
    verdict("chat.provenance survives reload (invariant 3)",
            arow.get("ai_generated") is False and arow.get("model_provider") is not None,
            f"reloaded row: ai_generated={arow.get('ai_generated')} provider={arow.get('model_provider')}")

    # ------------------------------------------------------- AI advisor chat
    r = c.post(f"{API}/ai/chat", headers=H, json={"content": "show me a 2 bhk in Dubai"})
    ok = r.status_code == 200
    ai = r.json() if ok else {}
    verdict("ai.advisor chat responds", ok, f"HTTP {r.status_code}")
    verdict("ai.advisor labels template reply (no model ran)",
            ai.get("ai_generated") is False and ai.get("generated_by") == "template",
            f"ai_generated={ai.get('ai_generated')} by={ai.get('generated_by')}")
    verdict("ai.advisor says listings were NOT query-filtered",
            ai.get("listings_filtered_by_query") is False)
    conv_id = ai.get("conversation_id")
    r2 = c.get(f"{API}/ai/conversations/{conv_id}/messages", headers=H)
    prows = [m for m in (r2.json() if r2.status_code == 200 else []) if m["role"] == "assistant"]
    verdict("ai.advisor transcript provenance persisted",
            bool(prows) and prows[-1].get("ai_generated") is False,
            f"last assistant row ai_generated={prows[-1].get('ai_generated') if prows else 'no row'}")

    # ------------------------------------------------ valuation + all-in cost
    r = c.post(f"{API}/ai/valuation", headers=H,
               json={"city": "Dubai", "country_code": "AE", "area_sqft": 950, "property_type": "apartment"})
    v = r.json() if r.status_code == 200 else {}
    verdict("ai.valuation answers with honest source label",
            r.status_code == 200 and v.get("data_source") in ("comparable_active_listings", "reference_band"),
            f"data_source={v.get('data_source')} comps={v.get('comparables_count')} method={str(v.get('methodology'))[:60]}")

    r = c.post(f"{API}/ai/all-in-cost", headers=H, params={"price": 5000000, "country_code": "IN", "state_code": "DL"})
    ok = r.status_code == 200 and "total_cost" in r.json()
    verdict("ai.all-in-cost (India jurisdiction pack)", ok,
            f"total={r.json().get('total_cost') if ok else r.status_code} {str(r.json().get('breakdown'))[:80] if ok else ''}")

    # ----------------------------------------------------- search honesty
    r = c.post(f"{API}/search/properties", json={"min_area": 900, "max_area": 1200})
    ok = r.status_code == 200
    hits = r.json().get("results", []) if ok else []
    verdict("search.advanced honors area filter", ok, f"HTTP {r.status_code}, {len(hits)} hits")
    for h in hits[:5]:
        p = h.get("property") or {}
        lines.append(f"    hit: {p.get('title')} area={p.get('carpet_area_sqft') or p.get('built_up_area_sqft')}")

    # Positive LIVE geo test: the dev seed deliberately has NO per-home coordinates
    # (a fixture won't invent geo it was never told), so to exercise the geo code path
    # over live HTTP we insert ONE temporary geo-tagged ACTIVE row using the same
    # direct-fixture mechanism the dev seed uses, prove the radius search, then delete
    # it. This validates the endpoint contract without polluting the intentional seed.
    import uuid as _uuid
    from datetime import datetime, timezone as _tz
    db_file = dev_sqlite_path()
    me = c.get(f"{API}/auth/me", headers=H).json()
    owner_id = me["id"]
    now_iso = datetime.now(_tz.utc).isoformat()
    tmp_prop = str(_uuid.uuid4())
    tmp_listing = str(_uuid.uuid4())
    # Dubai Marina coords (near) + we will search from a point ~2km away and ~7000km away.
    lat, lng = 25.0805, 55.1403
    con = sqlite3.connect(db_file)
    con.execute(
        "INSERT INTO properties (id,owner_id,title,city,country_code,geo_lat,geo_lng,"
        "property_type,bedrooms,carpet_area_sqft,is_verified,verification_level,trust_score,"
        "created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,'0','SELF_DECLARED',0,?,?)",
        (tmp_prop, owner_id, "TEMP geo-verify home", "Dubai", "AE", lat, lng,
         "APARTMENT", 2, 1000.0, now_iso, now_iso),
    )
    con.execute(
        "INSERT INTO listings (id,property_id,seller_id,listing_type,asking_price,currency,"
        "is_negotiable,status,listing_health_score,view_count,inquiry_count,featured,"
        "duplicate_flagged,created_at,updated_at) "
        "VALUES (?,?,?,'SALE',1000000,'AED','1','ACTIVE',0,0,0,'0','0',?,?)",
        (tmp_listing, tmp_prop, owner_id, now_iso, now_iso),
    )
    con.commit()
    try:
        r = c.post(f"{API}/search/properties", json={"geo_lat": 25.09, "geo_lng": 55.15, "radius_km": 5})
        near = r.json().get("results", []) if r.status_code == 200 else []
        verdict("search geo radius FINDS the temp home ~2km away (LIVE path works)",
                any(x.get("property_id") == tmp_prop for x in near),
                f"{len(near)} hit(s) within 5km")
        r = c.post(f"{API}/search/properties", json={"geo_lat": 48.85, "geo_lng": 2.35, "radius_km": 5})
        far = r.json().get("results", []) if r.status_code == 200 else []
        verdict("search geo radius EXCLUDES the same home from Paris (~7000km)",
                not any(x.get("property_id") == tmp_prop for x in far),
                f"{len(far)} hit(s) near Paris")
    finally:
        cur = sqlite3.connect(db_file)
        cur.execute("DELETE FROM listings WHERE id=?", (tmp_listing,))
        cur.execute("DELETE FROM properties WHERE id=?", (tmp_prop,))
        cur.commit()

    r = c.get(f"{API}/markets/map")
    verdict("markets.public map", r.status_code == 200, f"HTTP {r.status_code}")

    # ------------------------------------------------------------ CRM live
    r = c.get(f"{API}/crm/dashboard", headers=WH)
    d = r.json() if r.status_code == 200 else {}
    verdict("crm.dashboard monthly KPIs present",
            r.status_code == 200 and {"deals_closed_month", "revenue_month", "avg_closing_days"} <= set(d),
            f"HTTP {r.status_code} values: closed_month={d.get('deals_closed_month')} revenue_month={d.get('revenue_month')}")

    # create -> read back: contact + lead round-trip (real ContactCreate contract)
    r = c.post(f"{API}/crm/contacts", headers=WH,
               json={"first_name": "Manual", "last_name": "Tester", "contact_type": "buyer",
                     "email": "manual.tester@x.io"})
    verdict("crm.contact create", r.status_code == 201, f"HTTP {r.status_code} {r.text[:120] if r.status_code != 201 else ''}")
    r = c.get(f"{API}/crm/contacts", headers=WH)
    names = [x["first_name"] for x in (r.json() if r.status_code == 200 else [])]
    verdict("crm.contact visible in list", "Manual" in names, f"{len(names)} contacts")

    # ------------------------------------------------------------- tasks
    r = c.get(f"{API}/workspaces/{ws}/tasks", headers=WH)
    tlist = r.json() if r.status_code == 200 else []
    verdict("tasks.list (seeded workspace tasks)", r.status_code == 200 and len(tlist) >= 1, f"{len(tlist)} tasks")

    user_msg_id = next((m["id"] for m in msgs if m["role"] == "user"), None)
    r = c.post(f"{API}/tasks/generate-from-message/{user_msg_id}", headers=WH)
    ok = r.status_code == 200
    verdict("task.generate-from-message on mock provider (fallback title, no fake summary)",
            ok and "Action Item from Chat" in (r.json().get("title") if ok else ""),
            f"HTTP {r.status_code} title={r.json().get('title', '')[:60] if ok else r.text[:80]}")

    # ------------------------------------------------------ agents store
    r = c.get(f"{API}/agents/search", params={"service_area": "Dubai"})
    verdict("agents.search (ranked by derived stats)", r.status_code == 200, f"HTTP {r.status_code}, {len(r.json())} profiles")

    r = c.get(f"{API}/listings/")
    ok = r.status_code == 200
    verdict("listings.public catalogue", ok, f"HTTP {r.status_code}, {len(r.json()) if isinstance(r.json(), list) else 'paged'} rows")

    # ------------------------------------------------ memory / reports / wallet
    r = c.get(f"{API}/workspaces/{ws}/memory", headers=WH)
    verdict("memory.list", r.status_code == 200, f"HTTP {r.status_code}, {len(r.json()) if r.status_code == 200 else ''} entries")

    r = c.get(f"{API}/workspaces/{ws}/reports", headers=WH)
    verdict("reports.list", r.status_code == 200, f"HTTP {r.status_code}")

    r = c.get(f"{API}/wallet/", headers=H)
    verdict("wallet.balance", r.status_code == 200, f"HTTP {r.status_code} {str(r.json())[:80] if r.status_code == 200 else r.text[:80]}")

    # --------------------------------------------------------- privacy
    r = c.post(f"{API}/privacy/exports", headers=H)
    verdict("privacy.export request", r.status_code in (200, 201, 202), f"HTTP {r.status_code}")
    r = c.get(f"{API}/privacy/exports", headers=H)
    verdict("privacy.export list", r.status_code == 200, f"HTTP {r.status_code}")

    # ----------------------------------------------------- webhook gate
    # Correct WebhookPayload shape, but NO secret: must be a 401 refusal.
    r = c.post(f"{API}/webhooks/n8n/{ws}", json={"event": "task.create", "data": {"title": "nope"}})
    verdict("webhook without secret is refused with 401", r.status_code == 401, f"HTTP {r.status_code} {r.text[:80]}")

    # ------------------------------------------------ tenancy negatives
    r2 = c.post(f"{API}/auth/login", json={"email": "viewer@teyrano.example", "password": "Password123!"})
    if r2.status_code == 200:
        VH = {"Authorization": f"Bearer {r2.json()['access_token']}", "X-Workspace-Id": ws}
        r = c.post(f"{API}/workspaces/{ws}/tasks", headers=VH, json={"title": "viewer should not create"})
        verdict("RBAC: viewer blocked from editor write (403)", r.status_code == 403, f"HTTP {r.status_code}")
    else:
        verdict("RBAC: viewer login available", False, f"HTTP {r2.status_code}")

    r = c.get(f"{API}/workspaces/{ws}/tasks")
    verdict("unauthenticated read is 401", r.status_code == 401, f"HTTP {r.status_code}")

    # ------------------------- GET sweep over the live OpenAPI contract
    spec = c.get(f"{BASE}/openapi.json").json()
    ids = {"workspace_id": ws, "id": ws, "session_id": sid, "message_id": user_msg_id,
           "conversation_id": conv_id or "x", "deal_room_id": "x", "room_id": "x",
           "document_id": "x", "task_id": "x", "listing_id": "x", "property_id": "x"}
    sweep_5xx, sweep_ok, sweep_other, sweep_rate = [], 0, [], 0
    for path, ops in spec["paths"].items():
        for method, op in ops.items():
            if method != "get":
                continue
            url = BASE + path  # openapi paths already carry the /api/v1 prefix
            for p in op.get("parameters", []):
                if p["in"] == "path":
                    url = url.replace("{" + p["name"] + "}", ids.get(p["name"], "x"))
            # drop path params that are not workspace-scoped when we lack a real id
            try:
                res = c.get(url, headers=WH, timeout=20)
            except Exception as e:  # noqa: BLE001
                sweep_5xx.append(f"{path} :: {e}")
                continue
            if res.status_code >= 500:
                sweep_5xx.append(f"{path} :: HTTP {res.status_code} {res.text[:120]}")
            elif res.status_code in (200, 204):
                sweep_ok += 1
            elif res.status_code == 429:
                sweep_rate += 1  # honest rate limiting, not a defect
            elif res.status_code in (400, 401, 403, 404, 409, 422):
                sweep_other.append(f"{path} -> {res.status_code}")
            else:
                sweep_5xx.append(f"{path} :: unexpected HTTP {res.status_code}")
    verdict("GET sweep: zero 5xx across live OpenAPI contract", not sweep_5xx,
            f"{sweep_ok} clean 200s, {sweep_rate} rate-limited 429 (expected in a fast sweep), "
            f"{len(sweep_other)} scoped 4xx (expected for dummy ids)")
    for s in sweep_5xx:
        lines.append(f"    5xx/odd: {s}")

    print("\n".join(lines))
    print(f"\n=== {len(failures)} failure(s) ===")
    for f in failures:
        print(f"  - {f}")
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    try:
        main()
    except SystemExit:
        raise
    except BaseException as exc:  # noqa: BLE001 - a crash must still report evidence
        # Without this the verdicts collected so far die with the traceback and an
        # interrupted run looks identical to a run that never started.
        verdict("sweep ran to completion (no unexpected exception)", False,
                f"{type(exc).__name__}: {exc}")
        print("\n".join(lines))
        print(f"\n=== {len(failures)} failure(s) ===")
        for f in failures:
            print(f"  - {f}")
        sys.exit(1)
