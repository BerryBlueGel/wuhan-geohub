#!/usr/bin/env bash
# ============================================================
# Wuhan GeoHub — OSM POI Data Importer (Bash+SQL version)
# Fetches real POIs from Overpass API using curl, processes with jq,
# and imports into PostgreSQL via psql.
# Idempotent by (osm_type, osm_id) UNIQUE constraint.
# ============================================================
set -euo pipefail

WORK_DIR="$(cd "$(dirname "$0")/.." && pwd)"
DB_HOST="${DB_HOST:-localhost}"
DB_PORT="${DB_PORT:-5432}"
DB_NAME="${DB_NAME:-wuhan_geohub}"
DB_USER="${DB_USER:-geohub}"
echo "[import] DB: ${DB_HOST}:${DB_PORT}/${DB_NAME}"

# Wuhan bbox: minLon,minLat,maxLon,maxLat
BBOX="29.96,113.68,31.37,115.08"

# Category → query tags (one query per category)
declare -A CAT_QUERIES
CAT_QUERIES["教育"]='node["amenity"~"school|university|college|library|kindergarten|language_school"]'
CAT_QUERIES["医疗"]='node["amenity"~"hospital|clinic|pharmacy|dentist|doctors|veterinary"]'
CAT_QUERIES["商业"]='node["shop"~"mall|supermarket|department_store|convenience"];node["amenity"~"bank|restaurant|cafe|fast_food|bar|pub|marketplace"]'
CAT_QUERIES["交通"]='node["railway"~"station|subway_entrance|tram_stop|halt"];node["amenity"~"bus_station|taxi|parking"];node["highway"="bus_stop"]'
CAT_QUERIES["文旅"]='node["tourism"~"attraction|museum|gallery|viewpoint|theme_park|zoo|aquarium|artwork|hotel|hostel|guest_house"];node["leisure"~"park|garden|nature_reserve|playground|sports_centre|stadium"];node["historic"~"monument|memorial|castle|ruins|archaeological_site|tomb"];node["amenity"~"theatre|cinema|arts_centre|place_of_worship"]'

CAT_IDS="教育=1 医疗=2 商业=3 交通=4 文旅=5"
IMPORT_BATCH="$(date +%Y%m%d-%H%M%S)"

total=0

for cat_entry in $CAT_IDS; do
  cat_name="${cat_entry%%=*}"
  cat_id="${cat_entry##*=}"
  query="${CAT_QUERIES[$cat_name]}"

  echo ""
  echo "--- ${cat_name} (cat_id=${cat_id}) ---"

  # Build Overpass QL
  overpass_ql="[out:json][timeout:60];(${query}(${BBOX}););out body center;"
  encoded_ql=$(node -e "console.log(encodeURIComponent(\`${overpass_ql}\`))" 2>/dev/null || echo "")

  if [ -z "$encoded_ql" ]; then
    echo "  [SKIP] could not encode query"
    continue
  fi

  echo "  Fetching from Overpass..."
  response=$(curl -s --max-time 90 "https://overpass-api.de/api/interpreter" -d "data=$encoded_ql" 2>/dev/null || echo '{"elements":[]}')

  # Count elements
  elem_count=$(node -e "try{let d=JSON.parse(require('fs').readFileSync('/dev/stdin','utf8'));console.log(d.elements?.length||0)}catch(e){console.log(0)}" <<< "$response" 2>/dev/null || echo "0")
  echo "  Overpass returned ${elem_count} elements"

  if [ "$elem_count" = "0" ]; then
    echo "  [EMPTY] no results"
    continue
  fi

  # Extract as SQL inserts via Python one-liner
  sql_file="${WORK_DIR}/scripts/tmp-import-${cat_name}.sql"
  python3 -c "
import json, sys, urllib.parse

WUHAN = (113.68, 29.96, 115.08, 31.37)
CAT_ID = ${cat_id}
BATCH = '${IMPORT_BATCH}'

def in_bbox(lon, lat):
    return WUHAN[0] <= lon <= WUHAN[2] and WUHAN[1] <= lat <= WUHAN[3]

def esc(s):
    return s.replace(\"'\", \"''\") if s else ''

data = json.load(sys.stdin)
sql = []
for el in data.get('elements', []):
    tags = el.get('tags', {})
    name = tags.get('name:zh', tags.get('name', ''))
    if not name or len(name) < 2:
        continue
    lat = el.get('lat') or (el.get('center', {}) or {}).get('lat')
    lon = el.get('lon') or (el.get('center', {}) or {}).get('lon')
    if lat is None or lon is None:
        continue
    if not in_bbox(lon, lat):
        continue
    osm_type = el.get('type', 'node')
    osm_id = el.get('id')
    if not osm_id:
        continue

    addr_parts = []
    for p in ('addr:district','addr:street','addr:housenumber','addr:city'):
        if tags.get(p):
            addr_parts.append(tags[p])
    address = ', '.join(addr_parts) if addr_parts else tags.get('addr:full', '武汉市')

    keep = {'amenity','shop','tourism','leisure','railway','highway','historic','aeroway','office','healthcare','religion','name:en','wheelchair','opening_hours','website','phone','cuisine','brand','operator'}
    slim = {k:v for k,v in tags.items() if k in keep}
    tags_json = json.dumps(slim, ensure_ascii=False)

    source_id = f\"osm-{osm_type}-{osm_id}\"

    sql.append(f\"\"\"INSERT INTO poi (name, category_id, address, district_id, source, source_id, osm_type, osm_id, lon, lat, tags, geom)
    VALUES (
        '{esc(name)}', {CAT_ID}, '{esc(address)}',
        (SELECT id FROM district
         WHERE ST_Contains(geom, ST_SetSRID(ST_MakePoint({lon}, {lat}), 4326))
         LIMIT 1),
        'osm', '{source_id}',
        '{osm_type}', {osm_id},
        {lon}, {lat},
        '{esc(tags_json)}'::jsonb,
        ST_SetSRID(ST_MakePoint({lon}, {lat}), 4326)
    )
    ON CONFLICT (osm_type, osm_id) WHERE osm_type IS NOT NULL AND osm_id IS NOT NULL
    DO UPDATE SET
        name = EXCLUDED.name,
        address = EXCLUDED.address,
        tags = EXCLUDED.tags,
        lon = EXCLUDED.lon,
        lat = EXCLUDED.lat,
        geom = EXCLUDED.geom,
        updated_at = NOW();\"\"\")

print('BEGIN;')
print('\\n'.join(sql))
print('COMMIT;')
" <<< "$response" > "$sql_file" 2>/dev/null

  lines=$(wc -l < "$sql_file" 2>/dev/null || echo 0)
  if [ "$lines" -lt 5 ]; then
    echo "  [SKIP] ${lines} SQL lines — nothing to import"
    rm -f "$sql_file"
    continue
  fi

  echo "  Generated ${lines} SQL lines"

  # Execute against DB
  result=$(docker exec -i wuhan-geohub-postgis psql -U "$DB_USER" -d "$DB_NAME" < "$sql_file" 2>&1 || echo "ERROR")
  # Count INSERT 0 N patterns
  insert_count=$(echo "$result" | grep -c "INSERT 0 1" 2>/dev/null || echo 0)
  echo "  Inserted ${insert_count} rows"

  total=$((total + insert_count))
  rm -f "$sql_file"
done

echo ""
echo "============================================"
echo "TOTAL imported: ${total} POIs"
echo "Import batch: ${IMPORT_BATCH}"
echo "Data source: OpenStreetMap contributors"
echo "License: ODbL 1.0"
echo "============================================"
