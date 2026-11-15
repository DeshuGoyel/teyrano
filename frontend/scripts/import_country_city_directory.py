#!/usr/bin/env python3
"""Build country options and per-continent major-city suggestions from GeoNames exports.

Usage:
  python scripts/import_country_city_directory.py \
    --country-info /path/to/countryInfo.txt \
    --cities /path/to/cities15000.zip \
    --snapshot-date YYYY-MM-DD

GeoNames data is CC BY 4.0. The cities15000 extract contains populated places
above its documented population threshold plus capitals. Population figures,
coordinates, and inventory/support claims are not emitted.
"""
from __future__ import annotations

import argparse
import json
import re
import unicodedata
import zipfile
from collections import defaultdict
from pathlib import Path
from typing import Any

COUNTRY_INFO_URL = "https://download.geonames.org/export/dump/countryInfo.txt"
CITIES_URL = "https://download.geonames.org/export/dump/cities15000.zip"
LICENSE_URL = "https://creativecommons.org/licenses/by/4.0/"
RETIRED_CODES = {"AN", "CS"}


def normalize_name(value: str) -> str:
    decomposed = unicodedata.normalize("NFKD", value).casefold()
    without_marks = "".join(char for char in decomposed if not unicodedata.combining(char))
    return re.sub(r"[^a-z0-9]+", " ", without_marks).strip()


def read_country_info(path: Path) -> list[dict[str, str]]:
    header: list[str] | None = None
    countries: list[dict[str, str]] = []
    for raw_line in path.read_text(encoding="utf-8").splitlines():
        line = raw_line.rstrip("\r")
        if not line:
            continue
        if line.startswith("#"):
            possible_header = line.lstrip("#").split("\t")
            if possible_header and possible_header[0] == "ISO":
                header = possible_header
            continue
        if header is None:
            raise ValueError("countryInfo.txt is missing its documented ISO header")
        fields = line.split("\t")
        if len(fields) < len(header):
            fields.extend([""] * (len(header) - len(fields)))
        countries.append(dict(zip(header, fields)))
    if not countries:
        raise ValueError("countryInfo.txt contains no country rows")
    return countries


def read_city_places(path: Path) -> dict[str, list[dict[str, Any]]]:
    """Return unique populated-place names per GeoNames country code."""
    places: dict[str, dict[str, dict[str, Any]]] = defaultdict(dict)
    with zipfile.ZipFile(path) as archive:
        text_files = [name for name in archive.namelist() if name.endswith(".txt")]
        if len(text_files) != 1:
            raise ValueError(f"Expected one GeoNames city text file, found {text_files}")
        with archive.open(text_files[0]) as stream:
            for raw_line in stream:
                fields = raw_line.decode("utf-8").rstrip("\r\n").split("\t")
                if len(fields) < 15 or fields[6] != "P":
                    continue
                code, name = fields[8].strip().upper(), fields[1].strip()
                if not code or not name:
                    continue
                key = normalize_name(name)
                try:
                    population = int(fields[14] or "0")
                except ValueError:
                    population = 0
                current = places[code].get(key)
                if current is None or population > current["population"]:
                    places[code][key] = {"name": name, "population": population}
    return {code: list(rows.values()) for code, rows in places.items()}


def build_directory(country_info: Path, cities_zip: Path, snapshot_date: str) -> dict[str, Any]:
    city_places = read_city_places(cities_zip)
    country_records = read_country_info(country_info)
    countries: list[dict[str, str]] = []
    capitals_by_code: dict[str, str] = {}
    cities_by_continent: dict[str, dict[str, list[dict[str, Any]]]] = defaultdict(dict)
    seen_codes: set[str] = set()

    for record in country_records:
        code = record.get("ISO", "").strip().upper()
        name = record.get("Country", "").strip()
        capital = record.get("Capital", "").strip()
        continent = record.get("Continent", "").strip().upper()
        if not re.fullmatch(r"[A-Z]{2}", continent):
            continent = "OT"
        if not code or not name or code in RETIRED_CODES:
            continue
        if code in seen_codes:
            raise ValueError(f"Duplicate GeoNames country/area code: {code}")
        seen_codes.add(code)
        capitals_by_code[code] = capital

        place_rows = city_places.get(code, [])
        capital_key = normalize_name(capital) if capital else ""
        candidates = [
            dict(place, is_capital=bool(capital_key and normalize_name(place["name"]) == capital_key))
            for place in place_rows
        ]
        if capital and not any(place["is_capital"] for place in candidates):
            candidates.append({"name": capital, "population": 0, "is_capital": True})

        # Capital first, then population rank; the rank is only for useful suggestions
        # and is deliberately not included in the public frontend data.
        candidates.sort(key=lambda place: (not place["is_capital"], -place["population"], place["name"].casefold()))
        cities_by_continent[continent][code] = [
            {"name": place["name"], "is_capital": bool(place["is_capital"])}
            for place in candidates
        ]
        countries.append({"code": code, "name": name, "continent": continent})

    countries.sort(key=lambda item: (item["name"].casefold(), item["code"]))
    if len(countries) < 190:
        raise ValueError(f"Unexpectedly small country/area set: {len(countries)}")
    if len({country["code"] for country in countries}) != len(countries):
        raise ValueError("Country/area codes are not unique")
    for country in countries:
        places = cities_by_continent[country["continent"]].get(country["code"], [])
        capital = capitals_by_code.get(country["code"], "")
        if capital and not any(city["is_capital"] for city in places):
            raise ValueError(f"Capital missing from selected city list for {country['code']}")
        names = [normalize_name(city["name"]) for city in places]
        if len(names) != len(set(names)):
            raise ValueError(f"Duplicate normalized city names for {country['code']}")

    source = {
        "name": "GeoNames",
        "license": "Creative Commons Attribution 4.0 (CC BY 4.0)",
        "license_url": LICENSE_URL,
        "country_data_url": COUNTRY_INFO_URL,
        "city_data_url": CITIES_URL,
        "snapshot_date": snapshot_date,
        "selection": "Country/area names from countryInfo; all populated-place names from cities15000 plus the listed capital when supplied. GeoNames documents cities15000 as cities with population over 15,000 or capitals. Historical codes AN and CS are excluded.",
    }
    return {"version": 1, "source": source, "countries": countries, "cities_by_continent": dict(cities_by_continent)}


def write_outputs(data: dict[str, Any], output_dir: Path) -> tuple[Path, int, int]:
    output_dir.mkdir(parents=True, exist_ok=True)
    country_output = output_dir / "country-options.json"
    country_output.write_text(
        json.dumps({"version": data["version"], "source": data["source"], "countries": data["countries"]},
                   ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    city_dir = output_dir / "city-options"
    city_dir.mkdir(parents=True, exist_ok=True)
    total_cities = 0
    for continent, grouped_cities in sorted(data["cities_by_continent"].items()):
        total_cities += sum(len(cities) for cities in grouped_cities.values())
        output = city_dir / f"{continent}.json"
        output.write_text(
            json.dumps({
                "version": data["version"],
                "source": data["source"],
                "continent": continent,
                "cities_by_country": grouped_cities,
            }, ensure_ascii=False, separators=(",", ":")) + "\n",
            encoding="utf-8",
        )
    return country_output, len(data["countries"]), total_cities


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--country-info", required=True, type=Path)
    parser.add_argument("--cities", required=True, type=Path)
    parser.add_argument("--snapshot-date", required=True, help="GeoNames dump date (YYYY-MM-DD)")
    parser.add_argument(
        "--output-dir",
        type=Path,
        default=Path(__file__).resolve().parents[1] / "src" / "data",
    )
    args = parser.parse_args()
    data = build_directory(args.country_info, args.cities, args.snapshot_date)
    output, country_count, city_count = write_outputs(data, args.output_dir)
    no_city_countries = sum(
        not data["cities_by_continent"][country["continent"]].get(country["code"], [])
        for country in data["countries"]
    )
    print(f"Wrote {country_count} country/area options to {output}")
    print(f"Wrote {city_count} major-city suggestions across {len(data['cities_by_continent'])} lazy continent chunks")
    print(f"{no_city_countries} country/area entries have no city names in this selected source")


if __name__ == "__main__":
    main()
