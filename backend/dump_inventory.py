"""Dump the inventory the prerendered city and listing pages are built from (S23).

The pages this feeds are the only genuinely indexable content the site does not
already have, so they can only be generated from what the database actually holds.
Zero ACTIVE listings must produce zero pages - the build then ships the three
static pages it shipped before, and the sitemap stays three URLs long. A page
written from a fixture or a seed would have a crawler index a home nobody listed,
which is the fabrication the honesty contract forbids rather than a shortcut.

Reads the same database the API serves (``DATABASE_URL``), so a deployment builds
its own inventory and a local build sees local data. ``INVENTORY_IS_DEMO=1``
labels the output as sample data: the generator then stamps every page ``noindex``
and says so on the page, so the pipeline can be driven in a browser without a
search engine ever indexing a sample home as a real one.

Usage (from backend/, with the venv):
    python dump_inventory.py                     # -> ../frontend/prerender/inventory.json
    INVENTORY_SNAPSHOT=... INVENTORY_IS_DEMO=1 python dump_inventory.py
"""

import asyncio
import json
import os
import sys
from typing import Any, Dict

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.core.database import AsyncSessionLocal, engine
# The aggregation lives in one service module so the prerendered pages and the public
# map (`api/v1/markets.py`) can never report different counts for the same market. This
# CLI re-exports the two names `tests/test_dump_inventory.py` imports, so the read-path
# contract stays pinned here where the snapshot is written.
from app.services.inventory import collect_inventory, slugify

__all__ = ["collect_inventory", "slugify", "write_snapshot", "run"]


DEFAULT_SNAPSHOT = os.path.join(
    os.path.dirname(os.path.abspath(__file__)), "..", "frontend", "prerender", "inventory.json"
)


def write_snapshot(snapshot: Dict[str, Any], path: str) -> None:
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as handle:
        json.dump(snapshot, handle, indent=2, sort_keys=False)
        handle.write("\n")


async def run(path: str) -> Dict[str, Any]:
    # A one-shot read must not dump every statement into the build log: DEBUG turns
    # engine echo on in development, and this runs as a build step.
    engine.echo = False
    async with AsyncSessionLocal() as session:
        snapshot = await collect_inventory(session)
    write_snapshot(snapshot, path)
    return snapshot


if __name__ == "__main__":
    target = os.environ.get("INVENTORY_SNAPSHOT", DEFAULT_SNAPSHOT)
    result = asyncio.run(run(target))
    totals = result["totals"]
    print(f"Inventory snapshot -> {target}")
    print(
        f"  {totals['active_listings']} ACTIVE listings, {totals['cities']} city page(s), "
        f"{totals['uncitied_listings']} without a city"
        + ("  [DEMO - pages will be noindex]" if result["demo"] else "")
    )
    if not result["cities"]:
        print("  No city has ACTIVE inventory, so the build generates no indexable pages.")
