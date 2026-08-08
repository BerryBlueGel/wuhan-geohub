#!/usr/bin/env python3
"""
Wuhan GeoHub — OSM POI Bulk Importer
Fetches 1000-2000 REAL POIs from OpenStreetMap Overpass API for Wuhan.
Covers all 5 categories: education, healthcare, commercial, transport, tourism.
Idempotent by (osm_type, osm_id) unique constraint.
Assigns district by spatial containment against actual district boundaries.
Requires: psycopg2, requests
Usage: python scripts/import-osm-pois-v2.py
"""

import json
import os
import sys
import time
import urllib.parse
import urllib.request

# ── DB config ──────────────────────────────────────────────
DB_CONFIG = {
    "host": os.environ.get("DB_HOST", "localhost"),
    "port": int(os.environ.get("DB_PORT", 5432)),
    "dbname": os.environ.get("DB_NAME", "wuhan_geohub"),
    "user": os.environ.get("DB_USER", "geohub"),
    "password": os.environ.get("DB_PASSWORD", "geohub_dev"),
}

OVERPASS_URL = "https://overpass-api.de/api/interpreter"

# Wuhan bounding box: minLon, minLat, maxLon, maxLat
WUHAN_BBOX = (113.68, 29.96, 115.08, 31.37)

# Category name → Overpass QL tag filters
CATEGORIES = {
    "教育": {
        "cat_id": 1,
        "tags": [
            'node["amenity"~"school|university|college|library|kindergarten|language_school"]',
            'node["office"~"educational_institution"]',
        ],
    },
    "医疗": {
        "cat_id": 2,
        "tags": [
            'node["amenity"~"hospital|clinic|pharmacy|dentist|doctors|veterinary"]',
            'node["healthcare"~"hospital|clinic|doctor|pharmacy|dentist"]',
        ],
    },
    "商业": {
        "cat_id": 3,
        "tags": [
            'node["shop"~"mall|supermarket|department_store|convenience|bakery|butcher|clothes|electronics|furniture|hairdresser|beauty|car_repair|mobile_phone"]',
            'node["amenity"~"bank|restaurant|cafe|fast_food|bar|pub|marketplace|atm|post_office|pharmacy"]',
            'node["office"~"company|government"]',
        ],
    },
    "交通": {
        "cat_id": 4,
        "tags": [
            'node["railway"~"station|subway_entrance|tram_stop|halt"]',
            'node["amenity"~"bus_station|taxi|ferry_terminal|parking"]',
            'node["highway"="bus_stop"]',
            'node["aeroway"="terminal"]',
        ],
    },
    "文旅": {
        "cat_id": 5,
        "tags": [
            'node["tourism"~"attraction|museum|gallery|viewpoint|theme_park|zoo|aquarium|artwork|hotel|hostel|guest_house|motel"]',
            'node["leisure"~"park|garden|nature_reserve|playground|sports_centre|stadium|pitch"]',
            'node["historic"~"monument|memorial|castle|ruins|archaeological_site|building|tomb"]',
            'node["amenity"~"theatre|cinema|arts_centre|community_centre|place_of_worship"]',
            'node["religion"~"buddhist|taoist|christian|muslim"]',
        ],
    },
}

# Import batch timestamp
IMPORT_BATCH = time.strftime("%Y%m%d-%H%M%S")


def point_in_bbox(lon, lat):
    return WUHAN_BBOX[0] <= lon <= WUHAN_BBOX[2] and WUHAN_BBOX[1] <= lat <= WUHAN_BBOX[3]


def build_query(cat_name, cfg):
    """Build Overpass QL for one category."""
    bbox_str = f"{WUHAN_BBOX[1]},{WUHAN_BBOX[0]},{WUHAN_BBOX[3]},{WUHAN_BBOX[2]}"
    union = "\n".join(f"    {tag}({bbox_str});" for tag in cfg["tags"])
    query = f"""
[out:json][timeout:60];
(
{union}
);
out body center;
"""
    return query


def fetch_category(cat_name, cfg):
    """Fetch POIs for one category from Overpass."""
    query = build_query(cat_name, cfg)
    data = urllib.parse.urlencode({"data": query}).encode("utf-8")
    req = urllib.request.Request(
        OVERPASS_URL, data=data, headers={"User-Agent": "WuhanGeoHub/1.0"}
    )
    try:
        with urllib.request.urlopen(req, timeout=90) as resp:
            result = json.loads(resp.read().decode("utf-8"))
        return result.get("elements", [])
    except Exception as e:
        print(f"  [ERROR] Overpass fetch failed for {cat_name}: {e}", file=sys.stderr)
        return []


def normalise(element, cat_id, osm_type, osm_id):
    """Convert OSM element → DB row dict."""
    tags = element.get("tags", {})

    # Name resolution: prefer Chinese name
    name = tags.get("name:zh", tags.get("name", ""))
    if not name or len(name) < 2:
        return None

    # Coordinates
    lat = element.get("lat") or element.get("center", {}).get("lat")
    lon = element.get("lon") or element.get("center", {}).get("lon")
    if lat is None or lon is None:
        return None

    if not point_in_bbox(lon, lat):
        return None

    # Address
    addr_parts = []
    for part in ("addr:district", "addr:street", "addr:housenumber", "addr:city"):
        if tags.get(part):
            addr_parts.append(tags[part])
    address = ", ".join(addr_parts) if addr_parts else tags.get("addr:full", "武汉市")

    # Keep relevant OSM tags
    keep_keys = {
        "amenity", "shop", "tourism", "leisure", "railway", "highway",
        "historic", "aeroway", "office", "healthcare", "religion",
        "name:en", "wheelchair", "opening_hours", "website", "phone",
        "cuisine", "brand", "operator", "operator:type",
    }
    slim_tags = {k: v for k, v in tags.items() if k in keep_keys}

    return {
        "name": name,
        "cat_id": cat_id,
        "address": address,
        "source": "osm",
        "osm_type": osm_type,
        "osm_id": osm_id,
        "lon": lon,
        "lat": lat,
        "tags": json.dumps(slim_tags, ensure_ascii=False),
        "import_batch": IMPORT_BATCH,
    }


def import_to_db(pois):
    """Idempotent UPSERT via ON CONFLICT on (osm_type, osm_id)."""
    try:
        import psycopg2
        import psycopg2.extras
    except ImportError:
        # Fallback: write to JSON
        with open("osm-pois-fallback.json", "w", encoding="utf-8") as f:
            json.dump(pois, f, ensure_ascii=False, indent=2)
        print(f"  psycopg2 not available. Wrote {len(pois)} POIs to osm-pois-fallback.json")
        return 0

    conn = psycopg2.connect(**DB_CONFIG)
    cur = conn.cursor()

    # Upsert: insert with ON CONFLICT DO UPDATE
    # District assignment is handled via spatial join in SQL
    inserted, updated = 0, 0
    for p in pois:
        try:
            cur.execute("""
                INSERT INTO poi (name, category_id, address, district_id,
                    source, source_id, osm_type, osm_id, lon, lat, tags, geom)
                VALUES (
                    %(name)s, %(cat_id)s, %(address)s,
                    (SELECT id FROM district
                     WHERE ST_Contains(geom, ST_SetSRID(ST_MakePoint(%(lon)s, %(lat)s), 4326))
                     LIMIT 1),
                    'osm', %(source_id)s,
                    %(osm_type)s, %(osm_id)s,
                    %(lon)s, %(lat)s,
                    %(tags)s::jsonb,
                    ST_SetSRID(ST_MakePoint(%(lon)s, %(lat)s), 4326)
                )
                ON CONFLICT (osm_type, osm_id) WHERE osm_type IS NOT NULL AND osm_id IS NOT NULL
                DO UPDATE SET
                    name = EXCLUDED.name,
                    address = EXCLUDED.address,
                    tags = EXCLUDED.tags,
                    lon = EXCLUDED.lon,
                    lat = EXCLUDED.lat,
                    geom = EXCLUDED.geom,
                    updated_at = NOW()
                RETURNING id
            """, {
                **p,
                "source_id": f"osm-{p['osm_type']}-{p['osm_id']}",
            })
            row = cur.fetchone()
            if row:
                inserted += 1
        except Exception as e:
            print(f"  [SKIP] {p['name']}: {e}", file=sys.stderr)

    conn.commit()
    cur.close()
    conn.close()
    return inserted


def main():
    print("=" * 60)
    print("Wuhan GeoHub — OSM POI Importer v2")
    print(f"Import batch: {IMPORT_BATCH}")
    print(f"Wuhan bbox: {WUHAN_BBOX}")
    print("=" * 60)

    total = 0
    # Rate limit: wait between category queries
    for cat_name, cfg in CATEGORIES.items():
        print(f"\n--- {cat_name} (cat_id={cfg['cat_id']}) ---")
        elements = fetch_category(cat_name, cfg)
        print(f"  Overpass returned {len(elements)} elements")

        pois = []
        for el in elements:
            osm_type = el.get("type", "node")
            osm_id = el.get("id")
            if not osm_id:
                continue
            p = normalise(el, cfg["cat_id"], osm_type, osm_id)
            if p:
                pois.append(p)

        print(f"  Normalised {len(pois)} valid POIs")

        if pois:
            n = import_to_db(pois)
            print(f"  Inserted/updated {n} into DB")
            total += n

        # Wait between categories to be kind to Overpass API
        if cat_name != list(CATEGORIES.keys())[-1]:
            time.sleep(3)

    print(f"\n{'=' * 60}")
    print(f"TOTAL imported: {total} POIs")
    print(f"Data source: OpenStreetMap contributors")
    print(f"License: ODbL 1.0")
    print(f"Attribution: © OpenStreetMap contributors")
    print(f"{'=' * 60}")


if __name__ == "__main__":
    main()
