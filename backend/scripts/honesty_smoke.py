"""Post-deploy honesty smoke test: does this deployment claim things it cannot know?

Unit tests prove the code path; this proves the *running* deployment - the one with
whatever provider, database and seed state it actually has. Run it after a deploy and
after changing provider config:

    python scripts/honesty_smoke.py --base-url http://127.0.0.1:8000 \
        --email owner@example.com --password '...'

Exit code is non-zero if any answer is presented as AI output without provenance, if a
degraded answer carries citations, or if the listing template asserts claims the platform
has not verified. It never writes data beyond a chat session, a report and a listing
draft in the workspace you authenticate to, so use a staging workspace.
"""
import argparse
import re
import sys

import httpx

#: Facts a public listing draft may not assert without a verification record.
FORBIDDEN_CLAIMS = [
    r"verified\s+(legal\s+)?title",
    r"\bOC/CC\b",
    r"\bROI\b",
    r"zero\s+society\s+dues",
    r"100%\s+verified",
    r"immediate\s+possession",
]

DEGRADED_MARKERS = ("no AI provider configured", "could not be answered", "no answer was generated")


class Check:
    def __init__(self) -> None:
        self.failures: list[str] = []

    def ok(self, condition: bool, label: str, detail: str = "") -> None:
        print(f"  {'PASS' if condition else 'FAIL'}  {label}{f' - {detail}' if detail else ''}")
        if not condition:
            self.failures.append(label)


def run(base_url: str, email: str, password: str) -> int:
    check = Check()
    base = base_url.rstrip("/") + "/api/v1"
    with httpx.Client(base_url=base, timeout=60) as client:
        login = client.post("/auth/login", json={"email": email, "password": password})
        if login.status_code != 200:
            print(f"login failed: HTTP {login.status_code} {login.text[:200]}")
            return 2
        headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

        workspaces = client.get("/workspaces", headers=headers).json()
        if not workspaces:
            print("no workspace for this account - register one and seed it first")
            return 2
        workspace_id = workspaces[0]["id"]
        print(f"target: {base} workspace={workspaces[0]['name']}")

        print("\nchat answer provenance")
        session_id = client.post(
            f"/workspaces/{workspace_id}/chat/sessions",
            json={"title": "Deploy honesty smoke test"},
            headers=headers,
        ).json()["id"]
        message = client.post(
            f"/chat/sessions/{session_id}/messages",
            json={"content": "What does the escrow document say about timelines?"},
            headers=headers,
        ).json()
        ai_generated = message.get("ai_generated")
        check.ok(isinstance(ai_generated, bool), "message reports ai_generated",
                 detail=f"ai_generated={ai_generated} model_provider={message.get('model_provider')}")
        if ai_generated is False:
            content = message.get("content") or ""
            check.ok(
                any(marker in content for marker in DEGRADED_MARKERS),
                "a non-AI answer says so in its own text",
                detail=content[:70],
            )
            check.ok(not message.get("citations"), "a non-AI answer carries no citations")
        elif ai_generated is None:
            check.ok(False, "provenance column is NULL - the database is older than the code")

        print("\nwrite endpoints never persist invented analysis")
        report = client.post(
            f"/workspaces/{workspace_id}/reports",
            json={"type": "executive", "format": "markdown", "prompt_focus": "all documents"},
            headers=headers,
        )
        if report.status_code == 503:
            check.ok(True, "report refused to store output it could not generate")
        elif report.status_code in (200, 201):
            body = report.json()["content"]
            check.ok(
                any(marker in body for marker in DEGRADED_MARKERS),
                "a stored report is either real AI or visibly labelled",
                detail=body[:70],
            )
        else:
            check.ok(False, f"unexpected report status {report.status_code}", report.text[:120])

        print("\nindexing failures are visible")
        documents = client.get(f"/workspaces/{workspace_id}/documents", headers=headers).json()
        broken = [d for d in documents if d.get("status") == "failed" and not d.get("error_message")]
        check.ok(not broken, "every failed document explains itself", detail=f"{len(broken)} silent failures")

        print("\npublic listing draft asserts nothing unverified")
        draft = client.post(
            "/ai/generate-listing",
            params={"title": "Smoke Test Tower", "property_type": "apartment", "bedrooms": 2, "city": "Pune"},
            json=["Lift", "Power Backup"],
        ).json()
        text = " ".join(str(draft.get(field, "")) for field in ("headline", "description_en", "description_hi"))
        # A CONFIRM: line is a question the publisher must answer, not a claim the
        # platform is making, so only the assert-free prose is scanned.
        prose = "\n".join(
            line
            for field in ("headline", "description_en", "description_hi")
            for line in str(draft.get(field, "")).splitlines()
            if "CONFIRM" not in line.upper()
        )
        offenders = [pattern for pattern in FORBIDDEN_CLAIMS if re.search(pattern, prose, re.I)]
        check.ok(not offenders, "no unverifiable legal/return claims in the draft", detail=", ".join(offenders))
        check.ok(draft.get("ai_generated") is False, "a template is not passed off as AI output")
        check.ok(bool(draft.get("requires_human_review")), "the draft asks for human review")
        check.ok("CONFIRM" in text, "unconfirmed facts stay visible placeholders")

    print()
    if check.failures:
        print(f"HONESTY SMOKE TEST FAILED ({len(check.failures)}): " + "; ".join(check.failures))
        return 1
    print("HONESTY SMOKE TEST PASSED - this deployment labels what it cannot know.")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-url", default="http://127.0.0.1:8000")
    parser.add_argument("--email", required=True)
    parser.add_argument("--password", required=True)
    args = parser.parse_args()
    return run(args.base_url, args.email, args.password)


if __name__ == "__main__":
    sys.exit(main())
