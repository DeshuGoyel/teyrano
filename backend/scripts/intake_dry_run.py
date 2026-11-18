r"""S25 + S12 end-to-end dry run: push an owner file into a *running* server.

The test suite already exercises this route, but inside a test process with a schema
`create_all()` built and a payload dict assembled by the test itself. This script is the
other half of the claim: a server booted by `uvicorn`, a database created by
`alembic upgrade head`, and a file read off disk and sent over real HTTP by an account
registered on the spot.

    # terminal 1 - a throwaway database, so the dry run cannot touch anything you care about
    cd backend
    $env:DATABASE_URL = "sqlite+aiosqlite:///./dry_run.db"
    # JSON form, not a bare address: pydantic-settings decodes a complex field as JSON
    # before config.py's own validator ever sees it, so an unquoted email kills the boot.
    $env:BOOTSTRAP_ADMIN_EMAILS = '["intake-dryrun-admin@teyrano.example"]'
    .\venv\Scripts\python.exe -m alembic upgrade head
    .\venv\Scripts\python.exe -m uvicorn app.main:app --port 8123

    # terminal 2 - this script
    .\venv\Scripts\python.exe scripts\intake_dry_run.py --base-url http://127.0.0.1:8123

What it proves: an owner file lands as draft homes that are invisible to an anonymous
reader, the batch records who asserted consent and for which domain, a second account
cannot read it, a platform admin can read the provenance a decision needs but not the
owner's file, a portal source is refused before any row is written, and re-pushing the
same file does not duplicate it.

What it does **not** prove, stated here so nobody has to infer it: the file is
`tests/data/firecrawl_sample.json` — the import CLI's own `to_foyer()` output over four
raw payloads that were **authored for this repository**. No live scrape ran,
`harbourrealty.ae` is not a business data source, and the consent inside it is synthetic
and self-attested. A real pilot owner file has still not been ingested; this run only
proves the route is capable of receiving one. Exit code is non-zero if any check fails.
"""
import argparse
import json
import sys
import uuid
from pathlib import Path
from typing import Any, Dict, List

import httpx

#: Throwaway accounts on the dry-run database. The password is strong because the
#: register endpoint enforces strength, not because these accounts are worth protecting.
#: The domain is the one the test suite already uses: `.test` and `.invalid` addresses are
#: rejected by the register endpoint's own email validation, so a script that invented one
#: would fail for a reason that has nothing to do with intake.
PASSWORD = "DryRun!intake-2026"
#: Default reviewer account; override with --admin-email to match whatever allowlist the
#: server was booted with. If it is not on that allowlist the reviewer read is a 403.
ADMIN_EMAIL = "intake-dryrun-admin@teyrano.example"


class Check:
    def __init__(self) -> None:
        self.failures: list[str] = []

    def ok(self, condition: bool, label: str, detail: str = "") -> bool:
        print(f"  {'PASS' if condition else 'FAIL'}  {label}{f' - {detail}' if detail else ''}")
        if not condition:
            self.failures.append(label)
        return condition

    def http(self, response: httpx.Response, expected: int, label: str) -> bool:
        """Assert a status code, and show the body when it is not what we asked for."""
        if response.status_code == expected:
            return self.ok(True, label, f"HTTP {expected}")
        return self.ok(False, label, f"want {expected}, got {response.status_code}: "
                                    f"{response.text[:180].replace(chr(10), ' ')}")

    def shape(self, row: dict, keys: List[str], label: str) -> bool:
        """Assert the keys a check is about to read are actually there.

        Without it a schema rename would look like "the home arrived with no badges" -
        a wrong claim about the product rather than a wrong claim about this script.
        """
        missing = [k for k in keys if k not in row]
        return self.ok(not missing, label, f"missing {missing}" if missing else "")


def _register(client: httpx.Client, check: Check, email: str, name: str) -> Dict[str, str]:
    """A token for a throwaway account.

    Registers it, and logs in if the account survived from an earlier run against the
    same database - so a second dry run measures the route again instead of dying on a
    400 that has nothing to do with what is being tested.
    """
    response = client.post(
        "/auth/register",
        json={"accepted_terms": True, "accepted_privacy_notice": True, "email": email, "name": name, "password": PASSWORD},
    )
    if response.status_code == 400:
        response = client.post("/auth/login", json={"email": email, "password": PASSWORD})
    if not check.http(response, 200 if response.url.path.endswith("/login") else 201,
                      f"gets a token for {email}"):
        sys.exit(f"cannot authenticate as {email}: {response.text[:200]}")
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def run(base_url: str, file_path: Path, keep: bool, admin_email: str, limit: int) -> int:
    check = Check()
    payload = json.loads(file_path.read_text(encoding="utf-8"))
    base = base_url.rstrip("/") + "/api/v1"
    print(f"file: {file_path} ({len(payload.get('listings', []))} listings, site {payload.get('site')})")
    print(f"target: {base}")
    print("NOTE: synthetic, self-attested content - not pilot business data.\n")

    with httpx.Client(base_url=base, timeout=60) as client:
        health = client.get("/health")
        if not check.http(health, 200, "server answers /health"):
            return 2
        check.ok(health.json().get("database") == "connected",
                 "the database the server opened answers", detail=f"database={health.json().get('database')}")

        owner_email = f"intake-dryrun-owner-{uuid.uuid4().hex[:8]}@teyrano.example"
        other_email = f"intake-dryrun-other-{uuid.uuid4().hex[:8]}@teyrano.example"
        owner = _register(client, check, owner_email, "Dry Run Owner")
        other = _register(client, check, other_email, "Dry Run Stranger")
        admin = _register(client, check, admin_email, "Dry Run Reviewer")

        print("\nintake")
        created = client.post("/imports/", json=payload, headers=owner)
        if not check.http(created, 201, "POST /imports/ accepts the owner file"):
            return 2
        batch = created.json()
        counts = (batch["items_received"], batch["items_imported"],
                  batch["items_needs_fields"], batch["items_refused"])
        check.ok(counts[0] == len(payload["listings"]),
                 "the batch counts every entry the file carried", detail=f"received={counts[0]}")
        check.ok(sum(counts[1:]) == counts[0],
                 "imported + needs_fields + refused adds back to what was received", detail=str(counts))
        check.ok(batch["items_imported"] > 0, "at least one home was stored",
                 detail=f"imported={batch['items_imported']}")
        check.ok(batch["consent_asserted_by"] and batch["consent_asserted_by"] != str(payload["listings"][0]["agent_id"]),
                 "consent is attributed to the account, not the file's agent_id",
                 detail=f"asserted_by={batch['consent_asserted_by'][:8]}... ref={batch['source_agent_ref']}")
        message = batch["message"]
        check.ok("self-attested" in message and "No ownership check" in message,
                 "the summary says the claim is unverified in its own words", detail=message[:70])

        stored: List[Dict[str, Any]] = [
            e for e in batch["report"]["items"] if e.get("property_id")
        ]
        check.ok(len(stored) == batch["items_imported"],
                 "every stored home is named in the report", detail=f"{len(stored)} entries")

        print("\nwhat a draft is allowed to be")
        for entry in stored:
            pid, lid = entry["property_id"], entry.get("listing_id")
            mine = client.get(f"/properties/{pid}", headers=owner)
            anon_prop = client.get(f"/properties/{pid}")
            check.ok(mine.status_code == 200, f"owner reads their imported home {pid[:8]}",
                     detail=f"HTTP {mine.status_code}")
            check.ok(anon_prop.status_code == 404, f"an anonymous reader cannot ({pid[:8]})",
                     detail=f"HTTP {anon_prop.status_code}")
            if mine.status_code == 200:
                row = mine.json()
                check.shape(row, ["verification_level", "is_verified"], f"the passport carries the badge fields ({pid[:8]})")
                check.ok(row.get("verification_level") == "self_declared" and not row.get("is_verified"),
                         f"it arrived with zero badges ({pid[:8]})",
                         detail=f"level={row.get('verification_level')} is_verified={row.get('is_verified')}")
                check.ok("address_line1" not in row and "owner_id" not in row,
                         f"the passport a home is read through holds no address or owner id ({pid[:8]})")
            if lid:
                listing = client.get(f"/listings/{lid}", headers=owner)
                anon_listing = client.get(f"/listings/{lid}")
                if listing.status_code == 200:
                    check.shape(listing.json(), ["status", "view_count"], f"the listing row carries status and counters ({lid[:8]})")
                check.ok(listing.status_code == 200 and listing.json().get("status") == "draft",
                         f"its listing is draft, not active ({lid[:8]})",
                         detail=f"HTTP {listing.status_code} status={(listing.json().get('status') if listing.status_code == 200 else '?')}")
                check.ok(listing.status_code == 200 and listing.json().get("view_count") == 0,
                         f"a draft nobody can see has gathered no views ({lid[:8]})",
                         detail=f"view_count={listing.json().get('view_count') if listing.status_code == 200 else '?'}")
                check.ok(anon_listing.status_code == 404,
                         f"the draft listing is invisible anonymously ({lid[:8]})",
                         detail=f"HTTP {anon_listing.status_code}")

        print("\nthe reviewer's read (S12)")
        denied = client.get("/imports/pending-review", headers=other)
        check.http(denied, 403, "an ordinary account is refused the cross-tenant pile")
        foreign = client.get(f"/imports/{batch['id']}", headers=other)
        check.http(foreign, 404, "another account's batch reads as absent, not forbidden")

        queue = client.get("/imports/pending-review", headers=admin, params={"limit": limit})
        if check.http(queue, 200, "a platform admin reads the pending pile"):
            body = queue.json()
            by_id = {i["property_id"]: i for i in body["items"]}
            check.ok(all(e["property_id"] in by_id for e in stored),
                     "each imported home is in the pile",
                     detail=f"queue_length={body['queue_length']} truncated={body['truncated']}")
            # On a staging database the pile is everybody's drafts, so a coverage claim
            # made off a truncated page would be a guess. Raise --limit or use a fresh one.
            check.ok(body["truncated"] is False,
                     "the pile came back on one page, so the coverage claim above is complete",
                     detail=f"truncated={body['truncated']} at limit={limit}; raise --limit or "
                            "run against a fresh database")
            for pid, item in by_id.items():
                if pid not in {e["property_id"] for e in stored}:
                    continue
                prov = item["provenance"]
                check.ok(prov["source_domain"] == batch["source_domain"]
                         and prov["consent_asserted_by"] == batch["consent_asserted_by"],
                         f"provenance points back at this file ({item['title'][:28]})",
                         detail=f"domain={prov['source_domain']} basis={prov['consent_basis']}")
                note = prov["assertion_note"]
                check.ok("No ownership check has been run" in note and "verified" not in note.lower(),
                         f"the note refuses to read like a check ({item['title'][:28]})",
                         detail=note[:60])
                check.ok(item["verification_level"] == "self_declared",
                         f"reading the pile raised nothing ({item['title'][:28]})",
                         detail=item["verification_level"])
            blob = json.dumps(body)
            for key in ('"address_line1"', '"owner_id"', '"report"'):
                check.ok(key not in blob.lower(), f"the pile carries no {key} field")
            # The address *values* are what must not travel, and a warning sentence may
            # legitimately contain the word "address" - so the check names the strings, not
            # the vocabulary.
            stated_addresses = {entry["address"] for entry in payload["listings"] if entry.get("address")}
            for value in stated_addresses:
                check.ok(value not in blob, "no street address from the file reached the pile",
                         detail=f"{value[:32]}...")
            if not stated_addresses:
                # Not a failure: a file that states no address gives this check nothing to
                # measure, and saying so beats either passing vacuously or failing an owner
                # whose export simply does not carry addresses.
                print("  SKIP  no street address from the file reached the pile - the file "
                      "states no address, so there is nothing to measure")

        verif_queue = client.get("/verifications/queue", headers=admin)
        check.http(verif_queue, 200, "the verification queue still answers after the import")

        print("\nguards on the wire")
        repeat = client.post("/imports/", json=payload, headers=owner)
        check.http(repeat, 200, "re-pushing the same file is a duplicate, not a second import")
        check.ok(repeat.json().get("id") == batch["id"] and repeat.json().get("duplicate") is True,
                 "and returns the original batch", detail=f"id matched={repeat.json().get('id') == batch['id']}")

        portal = json.loads(file_path.read_text(encoding="utf-8"))
        portal["site"] = "https://www.bayut.com/search-for-properties"
        portal["listings"][0]["source"]["url"] = "https://www.bayut.com/property/1"
        refused = client.post("/imports/", json=portal, headers=owner)
        check.http(refused, 422, "a portal-sourced file is refused outright")
        check.ok((refused.json().get("detail") or {}).get("code") == "portal_source_blocked",
                 "with a machine-readable reason", detail=str(refused.json())[:90])

        silent = json.loads(file_path.read_text(encoding="utf-8"))
        for item in silent["listings"]:
            item["source"]["consent"] = {"basis": None, "confirmed_by": None}
        silent["consent"] = None
        no_consent = client.post("/imports/", json=silent, headers=owner)
        check.http(no_consent, 422, "a file that asserts nothing is refused")
        check.ok((no_consent.json().get("detail") or {}).get("code") == "consent_basis_missing",
                 "as a missing consent basis, not a default", detail=str(no_consent.json())[:90])

        still = client.get("/imports/", headers=owner)
        check.http(still, 200, "this account's imports list")
        check.ok(len(still.json()) == 1, "the refused files left no batch behind",
                 detail=f"{len(still.json())} batch(es)")
        check.ok(all(b["id"] == batch["id"] for b in still.json()),
                 "and the list holds only this account's own files")

        print("\ncleanup")
        print(f"  accounts: {owner_email}, {other_email}, {admin_email}")
        if not keep:
            print("  the database is yours to delete: this run wrote into the one the server opened.")
        print("  publish check: run python dump_inventory.py against this database -")
        print("  an intake dry run must still report 0 ACTIVE listings and 0 city page(s).")

    print()
    if check.failures:
        print(f"{len(check.failures)} check(s) FAILED: " + "; ".join(check.failures))
        return 1
    print("all checks passed - intake and the reviewer's read work on a running server.")
    print("still true after this run: no real pilot owner file has been ingested.")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--base-url", default="http://127.0.0.1:8123")
    parser.add_argument(
        "--file",
        default=str(Path(__file__).resolve().parent.parent / "tests" / "data" / "firecrawl_sample.json"),
        help="an owner file in the import CLI's own shape",
    )
    parser.add_argument("--keep", action="store_true", help="do not print the delete reminder")
    parser.add_argument("--admin-email", default=ADMIN_EMAIL,
                        help="a reviewer account on this deployment's BOOTSTRAP_ADMIN_EMAILS allowlist")
    parser.add_argument("--limit", type=int, default=50,
                        help="how many pending homes the reviewer read may page through")
    args = parser.parse_args()
    return run(args.base_url, Path(args.file), args.keep, args.admin_email, args.limit)


if __name__ == "__main__":
    sys.exit(main())
