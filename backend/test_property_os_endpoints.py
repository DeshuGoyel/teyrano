"""Direct verification script for Property OS AI Real Estate endpoints."""

import os
import sys

# Set SQLite test database URL before importing app modules
os.environ["DATABASE_URL"] = "sqlite+aiosqlite:///./test_nexus.db"
os.environ["TEST_DATABASE_URL"] = "sqlite+aiosqlite:///./test_nexus.db"

# Ensure backend root in path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from fastapi.testclient import TestClient
from app.main import app


def test_endpoints():
    print("=" * 60)
    print("Testing Property OS Endpoints with TestClient")
    print("=" * 60)

    # Enter the client as a context manager so the app's lifespan startup runs,
    # which provisions the schema (Base.metadata.create_all). Several endpoints
    # below read from the listings/properties tables and require that schema.
    with TestClient(app) as client:
        # 1. Root & Health
        r = client.get("/")
        assert r.status_code == 200, f"Root failed: {r.status_code}"
        print("✅ Root / -> 200 OK")

        # 2. Trending Searches (computed from active listings + engagement)
        r = client.get("/api/v1/search/trending")
        assert r.status_code == 200, f"Trending failed: {r.status_code}"
        print("✅ Search Trending -> 200 OK, items:", len(r.json()))

        # 3. Market Insights (computed from the platform's own inventory)
        r = client.get("/api/v1/ai/market-insights?city=Gurugram&country_code=IN")
        assert r.status_code == 200, f"Market Insights failed: {r.status_code}"
        data = r.json()
        print("✅ AI Market Insights -> 200 OK, City:", data["city"], "Rate:", data["avg_price_sqft"])

        # 4. All-In Cost Calculator
        r = client.post("/api/v1/ai/all-in-cost?price=10000000&country_code=IN")
        assert r.status_code == 200, f"All-In Cost failed: {r.status_code}"
        all_in = r.json()
        print("✅ AI All-In Cost -> 200 OK, Total:", all_in["total_cost"], all_in["currency"])

        # 5. AI Listing Generator
        r = client.post(
            "/api/v1/ai/generate-listing?title=Park+View&property_type=apartment&bedrooms=3&city=Gurugram",
            json=["Clubhouse", "Infinity Pool", "Tennis Court"],
        )
        assert r.status_code == 200, f"Listing Generator failed: {r.status_code}"
        gen = r.json()
        print("✅ AI Listing Generator -> 200 OK, Headline:", gen["headline"][:45] + "...")

        # 6. Agent Subscription Plans
        r = client.get("/api/v1/agents/subscriptions/plans")
        assert r.status_code == 200, f"Plans failed: {r.status_code}"
        plans = r.json()
        print("✅ Agent Plans -> 200 OK, Tiers available:", [p["tier"] for p in plans])

        # 7. Wanted Listings (honest empty until a public board exists)
        r = client.get("/api/v1/search/wanted")
        assert r.status_code == 200, f"Wanted failed: {r.status_code}"
        print("✅ Inverted Waitlist (Wanted) -> 200 OK, items:", len(r.json()))

    print("=" * 60)
    print("🎉 ALL PROPERTY OS ENDPOINT TESTS PASSED!")
    print("=" * 60)


if __name__ == "__main__":
    test_endpoints()
