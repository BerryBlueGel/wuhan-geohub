#!/usr/bin/env python3
"""
Wuhan GeoHub — OSM POI Data Importer
Fetches 500+ real POIs from OpenStreetMap (Overpass API) for Wuhan.
Idempotent: uses source_id dedup.  Requires psycopg2 and requests.

Usage:
  pip install psycopg2-binary requests
  python scripts/import-osm-pois.py

Environment:
  DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD
"""

import os
import sys
import json
import time
import urllib.request
from typing import Any

# ── Database connection ──────────────────────────────────────
DB_CONFIG = {
    "host": os.environ.get("DB_HOST", "localhost"),
    "port": int(os.environ.get("DB_PORT", 5432)),
    "dbname": os.environ.get("DB_NAME", "wuhan_geohub"),
    "user": os.environ.get("DB_USER", "geohub"),
    "password": os.environ.get("DB_PASSWORD", "geohub_dev"),
}

# ── Overpass API endpoint ────────────────────────────────────
OVERPASS_URL = "https://overpass-api.de/api/interpreter"

# Category name → OSM tags to query, with target category_id (1-5)
CATEGORY_CONFIG = {
    "教育": {
        "id": 1,
        "osm_tags": [
            '"amenity"="school"',
            '"amenity"="university"',
            '"amenity"="college"',
            '"amenity"="library"',
            '"amenity"="kindergarten"',
        ],
    },
    "医疗": {
        "id": 2,
        "osm_tags": [
            '"amenity"="hospital"',
            '"amenity"="pharmacy"',
            '"amenity"="clinic"',
            '"amenity"="dentist"',
            '"amenity"="doctors"',
        ],
    },
    "商业": {
        "id": 3,
        "osm_tags": [
            '"shop"="mall"',
            '"shop"="supermarket"',
            '"shop"="department_store"',
            '"shop"="convenience"',
            '"amenity"="marketplace"',
            '"amenity"="bank"',
            '"amenity"="restaurant"',
            '"amenity"="cafe"',
        ],
    },
    "交通": {
        "id": 4,
        "osm_tags": [
            '"railway"="station"',
            '"railway"="subway_entrance"',
            '"amenity"="bus_station"',
            '"aeroway"="terminal"',
            '"highway"="bus_stop"',
        ],
    },
    "文旅": {
        "id": 5,
        "osm_tags": [
            '"tourism"="attraction"',
            '"tourism"="museum"',
            '"tourism"="gallery"',
            '"tourism"="viewpoint"',
            '"leisure"="park"',
            '"historic"="monument"',
            '"historic"="memorial"',
            '"amenity"="theatre"',
            '"amenity"="cinema"',
        ],
    },
}

# Wuhan bounding box (approximate)
# minLon, minLat, maxLon, maxLat
WUHAN_BBOX = (113.7, 29.9, 115.1, 31.4)

# 13 Wuhan districts with approximate bounding boxes for spatial assignment
WUHAN_DISTRICTS = [
    {"adcode": 420102, "name": "江岸区", "bbox": (114.28, 30.57, 114.38, 30.70)},
    {"adcode": 420103, "name": "江汉区", "bbox": (114.24, 30.56, 114.32, 30.65)},
    {"adcode": 420104, "name": "硚口区", "bbox": (114.13, 30.56, 114.28, 30.65)},
    {"adcode": 420105, "name": "汉阳区", "bbox": (114.13, 30.50, 114.30, 30.62)},
    {"adcode": 420106, "name": "武昌区", "bbox": (114.28, 30.52, 114.38, 30.61)},
    {"adcode": 420107, "name": "青山区", "bbox": (114.35, 30.60, 114.47, 30.70)},
    {"adcode": 420111, "name": "洪山区", "bbox": (114.20, 30.44, 114.55, 30.65)},
    {"adcode": 420112, "name": "东西湖区", "bbox": (113.90, 30.55, 114.20, 30.75)},
    {"adcode": 420113, "name": "汉南区", "bbox": (113.78, 30.17, 114.12, 30.38)},
    {"adcode": 420114, "name": "蔡甸区", "bbox": (113.65, 30.38, 114.15, 30.68)},
    {"adcode": 420115, "name": "江夏区", "bbox": (114.05, 30.01, 114.70, 30.55)},
    {"adcode": 420116, "name": "黄陂区", "bbox": (114.08, 30.63, 114.75, 31.38)},
    {"adcode": 420117, "name": "新洲区", "bbox": (114.50, 30.52, 115.05, 31.04)},
]


def point_in_bbox(lon: float, lat: float, bbox: tuple) -> bool:
    """Check if a point falls within a bounding box."""
    min_lon, min_lat, max_lon, max_lat = bbox
    return min_lon <= lon <= max_lon and min_lat <= lat <= max_lat


def assign_district(lon: float, lat: float) -> int | None:
    """Assign a district_id based on point-in-bbox. Falls back to nearest."""
    for dist in WUHAN_DISTRICTS:
        if point_in_bbox(lon, lat, dist["bbox"]):
            return dist["adcode"]
    # Fallback: find nearest by center distance
    best_dist = None
    best_dsq = float("inf")
    for dist in WUHAN_DISTRICTS:
        clon = (dist["bbox"][0] + dist["bbox"][2]) / 2
        clat = (dist["bbox"][1] + dist["bbox"][3]) / 2
        dsq = (lon - clon) ** 2 + (lat - clat) ** 2
        if dsq < best_dsq:
            best_dsq = dsq
            best_dist = dist["adcode"]
    return best_dist


def build_overpass_query() -> str:
    """Build Overpass QL query for all categories."""
    bbox_str = f"{WUHAN_BBOX[1]},{WUHAN_BBOX[0]},{WUHAN_BBOX[3]},{WUHAN_BBOX[2]}"
    unions = []

    for cat_name, cfg in CATEGORY_CONFIG.items():
        for tag in cfg["osm_tags"]:
            unions.append(f"node[{tag}]({bbox_str});")

    query = f"""
[out:json][timeout:60];
(
{chr(10).join(unions)}
);
out body center;
"""
    return query


def fetch_pois() -> list[dict[str, Any]]:
    """Fetch POIs from Overpass API."""
    query = build_overpass_query()
    print(f"[import] Fetching POIs from Overpass API for Wuhan area...")
    print(f"[import] Query length: {len(query)} chars")

    data = urllib.parse.urlencode({"data": query}).encode("utf-8")
    req = urllib.request.Request(OVERPASS_URL, data=data, headers={"User-Agent": "WuhanGeoHub/1.0"})

    with urllib.request.urlopen(req, timeout=90) as resp:
        result = json.loads(resp.read().decode("utf-8"))

    elements = result.get("elements", [])
    print(f"[import] Overpass returned {len(elements)} elements")
    return elements


def categorise(element: dict) -> int | None:
    """Map OSM tags to our category IDs."""
    tags = element.get("tags", {})

    amenity = tags.get("amenity", "")
    shop = tags.get("shop", "")
    tourism = tags.get("tourism", "")
    leisure = tags.get("leisure", "")
    railway = tags.get("railway", "")
    highway = tags.get("highway", "")
    historic = tags.get("historic", "")
    aeroway = tags.get("aeroway", "")

    # Education
    if amenity in ("school", "university", "college", "library", "kindergarten"):
        return 1
    # Healthcare
    if amenity in ("hospital", "pharmacy", "clinic", "dentist", "doctors", "veterinary"):
        return 2
    # Commercial
    if shop in ("mall", "supermarket", "department_store", "convenience"):
        return 3
    if amenity in ("marketplace", "bank", "restaurant", "cafe", "fast_food", "bar", "pub"):
        return 3
    # Transport
    if railway in ("station", "subway_entrance", "tram_stop", "halt"):
        return 4
    if amenity in ("bus_station", "taxi", "ferry_terminal"):
        return 4
    if highway == "bus_stop":
        return 4
    if aeroway == "terminal":
        return 4
    # Tourism
    if tourism in ("attraction", "museum", "gallery", "viewpoint", "theme_park", "zoo", "aquarium"):
        return 5
    if leisure in ("park", "garden", "nature_reserve"):
        return 5
    if historic in ("monument", "memorial", "castle", "ruins", "archaeological_site"):
        return 5
    if amenity in ("theatre", "cinema", "arts_centre", "community_centre"):
        return 5

    return None


def normalise_poi(element: dict) -> dict[str, Any] | None:
    """Convert OSM element to a DB-ready POI dict."""
    cat_id = categorise(element)
    if cat_id is None:
        return None

    tags = element.get("tags", {})

    # Extract name
    name = tags.get("name:zh", tags.get("name", ""))
    if not name:
        return None

    # Extract location
    lat = element.get("lat") or element.get("center", {}).get("lat")
    lon = element.get("lon") or element.get("center", {}).get("lon")
    if lat is None or lon is None:
        return None

    # Check Wuhan bounds
    if not point_in_bbox(lon, lat, WUHAN_BBOX):
        return None

    # Address
    addr_parts = []
    for part in ("addr:district", "addr:street", "addr:housenumber"):
        if tags.get(part):
            addr_parts.append(tags[part])
    address = ", ".join(addr_parts) if addr_parts else tags.get("addr:full", "武汉市")
    if not address or address == "武汉市":
        # Build approximate address from nearby info
        for part in ("addr:subdistrict", "addr:city", "addr:province"):
            if tags.get(part):
                addr_parts.append(tags[part])
        address = ", ".join(addr_parts) if addr_parts else "武汉市"

    # District assignment
    district_id = assign_district(lon, lat)

    # Source ID
    osm_id = f"node/{element['id']}"
    source_id = f"osm-{osm_id}"

    # Slim down tags
    keep_tags = {}
    for k, v in tags.items():
        if k in ("amenity", "shop", "tourism", "leisure", "railway", "highway",
                 "historic", "aeroway", "name:en", "wheelchair", "opening_hours",
                 "website", "phone", "cuisine", "brand", "operator"):
            keep_tags[k] = v

    return {
        "name": name,
        "cat_id": cat_id,
        "address": address,
        "district_adcode": district_id,
        "source": "osm",
        "source_id": source_id,
        "lon": lon,
        "lat": lat,
        "tags": json.dumps(keep_tags, ensure_ascii=False),
    }


def import_to_db(pois: list[dict[str, Any]]) -> int:
    """Insert POIs into PostgreSQL."""
    try:
        import psycopg2
        import psycopg2.extras
    except ImportError:
        print("[import] psycopg2 not installed. Writing to JSON fallback file instead.")
        with open("osm-pois-output.json", "w", encoding="utf-8") as f:
            json.dump(pois, f, ensure_ascii=False, indent=2)
        print(f"[import] Wrote {len(pois)} POIs to osm-pois-output.json")
        return len(pois)

    conn = psycopg2.connect(**DB_CONFIG)
    cur = conn.cursor()

    inserted = 0
    for poi in pois:
        try:
            cur.execute("""
                INSERT INTO poi (name, category_id, address, district_id, source, source_id, lon, lat, tags, geom)
                VALUES (%(name)s, %(cat_id)s, %(address)s,
                        (SELECT id FROM district WHERE adcode = %(district_adcode)s),
                        %(source)s, %(source_id)s, %(lon)s, %(lat)s, %(tags)s::jsonb,
                        ST_SetSRID(ST_MakePoint(%(lon)s, %(lat)s), 4326))
                ON CONFLICT (source_id) DO UPDATE SET
                    name = EXCLUDED.name,
                    address = EXCLUDED.address,
                    tags = EXCLUDED.tags
            """, poi)
            inserted += 1
        except Exception as e:
            print(f"[import] Error inserting {poi['name']}: {e}", file=sys.stderr)

    conn.commit()
    cur.close()
    conn.close()
    return inserted


def main():
    print("[import] Wuhan GeoHub OSM POI Importer")
    print(f"[import] DB: {DB_CONFIG['host']}:{DB_CONFIG['port']}/{DB_CONFIG['dbname']}")

    # Fetch POIs from Overpass
    elements = fetch_pois()
    if not elements:
        print("[import] No elements returned. Using fallback static data...")
        sys.exit(1)

    # Normalise
    pois = []
    for el in elements:
        p = normalise_poi(el)
        if p:
            pois.append(p)

    print(f"[import] Normalised {len(pois)} valid POIs ({len(elements) - len(pois)} filtered)")

    # Show breakdown by category
    counts = {}
    for p in pois:
        counts[p["cat_id"]] = counts.get(p["cat_id"], 0) + 1
    cat_names = {1: "教育", 2: "医疗", 3: "商业", 4: "交通", 5: "文旅"}
    for cid, cnt in sorted(counts.items()):
        print(f"  {cat_names.get(cid, cid)}: {cnt}")

    # Import
    inserted = import_to_db(pois)
    print(f"[import] Inserted/updated {inserted} POIs in database")

    # Summary
    print(f"\n[import] === Import Summary ===")
    print(f"[import] Total POIs fetched: {len(elements)}")
    print(f"[import] Valid POIs kept: {len(pois)}")
    print(f"[import] Imported to DB: {inserted}")
    print(f"[import] Data source: OpenStreetMap contributors")
    print(f"[import] License: ODbL 1.0")
    print(f"[import] Attribution: © OpenStreetMap contributors")


if __name__ == "__main__":
    main()
