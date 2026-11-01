"""Curated market centroids for the public map (S04).

The map places one marker per market, so it needs a coordinate per city. The ledger
deliberately holds none a public surface may use: `properties.geo_lat/geo_lng` are
excluded from every public DTO (see the whitelist in `schemas/property_os.py` and the
"Deliberately absent" note in `services/inventory.py`) because a home's exact
coordinates plus its building name locate the owner. So the map is not drawn from any
listing's geo - it is drawn from this table of *approximate municipal centers*, which
is public geography, not personal data.

The table is curated by hand, not geocoded and not guessed at runtime. A market that
is not listed here has no coordinate and is reported as `unplaced` by the API rather
than dropped or given an invented pin: a marker is a claim about where a market is, and
an approximate city center is the most that can be honestly said about a whole market.
Coordinates are rounded to city-center precision on purpose - they resolve to a
metropolis, never to a street.

To add a market, add its `"<city lower>|<COUNTRY>"` key (the same key shape
`services.inventory.collect_inventory` uses) with a widely accepted civic center point.
"""

from typing import Dict, Optional

# city_key -> (lat, lng), rounded to approximate municipal-center precision. Keyed by
# the same `f"{city.strip().lower()}|{country_code.upper()}"` the inventory aggregation
# produces, so a market the ledger counts can be looked up without a second naming rule.
# Reference geography (national/statistical gazetteer city centers), not listing data.
CENTROIDS: Dict[str, tuple] = {
    # United Arab Emirates
    "dubai|AE": (25.2048, 55.2708),
    "abu dhabi|AE": (24.4539, 54.3773),
    "sharjah|AE": (25.3463, 55.4209),
    # India
    "mumbai|IN": (19.0760, 72.8777),
    "navi mumbai|IN": (19.0330, 73.0297),
    "thane|IN": (19.2183, 72.9781),
    "bengaluru|IN": (12.9716, 77.5946),
    "delhi|IN": (28.6139, 77.2090),
    "new delhi|IN": (28.6139, 77.2090),
    "gurugram|IN": (28.4595, 77.0266),
    "gurgaon|IN": (28.4595, 77.0266),
    "noida|IN": (28.5355, 77.3910),
    "hyderabad|IN": (17.3850, 78.4867),
    "pune|IN": (18.5204, 73.8567),
    "chennai|IN": (13.0827, 80.2707),
    "ahmedabad|IN": (23.0225, 72.5714),
    "kolkata|IN": (22.5726, 88.3639),
    "jaipur|IN": (26.9124, 75.7873),
    "lucknow|IN": (26.8467, 80.9462),
    # Other markets the global CRM surfaces
    "london|UK": (51.5074, -0.1278),
    "singapore|SG": (1.3521, 103.8198),
    "new york|US": (40.7128, -74.0060),
    "toronto|CA": (43.6532, -79.3832),
    "sydney|AU": (-33.8688, 151.2093),
    "riyadh|SA": (24.7136, 46.6753),
    "doha|QA": (25.2854, 51.5310),
}


def centroid_for(city: Optional[str], country_code: Optional[str]) -> Optional[tuple]:
    """The curated center point for a market, or None when it is not in the table.

    Returns None (never a guess) for a market with no curated entry, so the caller can
    report it as unplaced instead of inventing a location.
    """
    if not city or not city.strip():
        return None
    key = f"{city.strip().lower()}|{(country_code or '').upper()}"
    return CENTROIDS.get(key)
