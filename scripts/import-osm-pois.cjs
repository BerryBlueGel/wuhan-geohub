#!/usr/bin/env node
// ============================================================
// Wuhan GeoHub — OSM POI Importer (Node.js version)
// Fetches POIs from Overpass API, generates SQL, pipes to psql.
// Idempotent by (osm_type, osm_id) UNIQUE constraint.
// ============================================================

const { execSync } = require('child_process')
const https = require('https')
const querystring = require('querystring')

const DB_HOST = process.env.DB_HOST || 'localhost'
const DB_PORT = process.env.DB_PORT || '5432'
const DB_NAME = process.env.DB_NAME || 'wuhan_geohub'
const DB_USER = process.env.DB_USER || 'geohub'

const BBOX = { minLon: 113.68, minLat: 29.96, maxLon: 115.08, maxLat: 31.37 }
const IMPORT_BATCH = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 17)

const CATEGORIES = {
  '教育': {
    cat_id: 1,
    tags: [
      'node["amenity"~"school|university|college|library|kindergarten|language_school"]',
    ],
    split: false,
  },
  '医疗': {
    cat_id: 2,
    tags: [
      'node["amenity"~"hospital|clinic|pharmacy|dentist|doctors|veterinary"]',
      'node["healthcare"~"hospital|clinic|doctor|pharmacy|dentist"]',
    ],
    split: false,
  },
  '商业': {
    cat_id: 3,
    tags: [
      'node["shop"~"mall|supermarket|department_store|convenience"]',
      'node["amenity"~"bank|restaurant|cafe|fast_food|bar|pub|marketplace"]',
    ],
    split: true,
  },
  '交通': {
    cat_id: 4,
    tags: [
      'node["railway"~"station|subway_entrance|tram_stop|halt"]',
      'node["amenity"~"bus_station|taxi|parking"]',
      'node["highway"="bus_stop"]',
    ],
    split: true,
  },
  '文旅': {
    cat_id: 5,
    tags: [
      'node["tourism"~"attraction|museum|gallery|viewpoint|theme_park|zoo|aquarium|artwork|hotel|hostel|guest_house"]',
      'node["leisure"~"park|garden|nature_reserve|playground|sports_centre|stadium"]',
      'node["historic"~"monument|memorial|castle|ruins|archaeological_site|tomb"]',
      'node["amenity"~"theatre|cinema|arts_centre|place_of_worship"]',
    ],
    split: true,
  },
}

function fetchOverpass(query) {
  return new Promise((resolve, reject) => {
    const encoded = encodeURIComponent(query)
    const url = `https://overpass-api.de/api/interpreter?data=${encoded}`
    const options = {
      headers: {
        'User-Agent': 'WuhanGeoHub/1.0',
        'Accept': 'application/json',
      },
      timeout: 90000,
    }
    https.get(url, options, (res) => {
      let body = ''
      res.on('data', (chunk) => { body += chunk })
      res.on('end', () => {
        try { resolve(JSON.parse(body)) }
        catch (e) { reject(new Error(`JSON parse failed: ${e.message} (first 200 chars: ${body.substring(0,200)})`)) }
      })
    }).on('error', reject)
    .on('timeout', function() { this.destroy(); reject(new Error('timeout')) })
  })
}

function inBbox(lon, lat) {
  return lon >= BBOX.minLon && lon <= BBOX.maxLon && lat >= BBOX.minLat && lat <= BBOX.maxLat
}

function esc(s) {
  return (s || '').replace(/'/g, "''")
}

function normalise(element, catId, osmType, osmId) {
  const tags = element.tags || {}
  const name = tags['name:zh'] || tags['name'] || ''
  if (!name || name.length < 2) return null

  const lat = element.lat || (element.center && element.center.lat)
  const lon = element.lon || (element.center && element.center.lon)
  if (lat == null || lon == null) return null
  if (!inBbox(lon, lat)) return null

  const addrParts = []
  for (const p of ['addr:district', 'addr:street', 'addr:housenumber', 'addr:city']) {
    if (tags[p]) addrParts.push(tags[p])
  }
  const address = addrParts.length > 0 ? addrParts.join(', ') : (tags['addr:full'] || '武汉市')

  const keepKeys = new Set([
    'amenity', 'shop', 'tourism', 'leisure', 'railway', 'highway',
    'historic', 'aeroway', 'office', 'healthcare', 'religion',
    'name:en', 'wheelchair', 'opening_hours', 'website', 'phone',
    'cuisine', 'brand', 'operator',
  ])
  const slimTags = {}
  for (const [k, v] of Object.entries(tags)) {
    if (keepKeys.has(k)) slimTags[k] = v
  }

  return {
    name: esc(name),
    categoryId: catId,
    address: esc(address),
    source: 'osm',
    sourceId: `osm-${osmType}-${osmId}`,
    osmType,
    osmId,
    lon,
    lat,
    tags: esc(JSON.stringify(slimTags)),
    batch: IMPORT_BATCH,
  }
}

function generateSQL(pois) {
  const lines = ['BEGIN;']
  for (const p of pois) {
    lines.push(`
INSERT INTO poi (name, category_id, address, district_id, source, source_id, osm_type, osm_id, lon, lat, tags, geom)
VALUES (
    '${p.name}', ${p.categoryId}, '${p.address}',
    (SELECT id FROM district
     WHERE ST_Contains(geom, ST_SetSRID(ST_MakePoint(${p.lon}, ${p.lat}), 4326))
     LIMIT 1),
    '${p.source}', '${p.sourceId}',
    '${p.osmType}', ${p.osmId},
    ${p.lon}, ${p.lat},
    '${p.tags}'::jsonb,
    ST_SetSRID(ST_MakePoint(${p.lon}, ${p.lat}), 4326)
)
ON CONFLICT (osm_type, osm_id) WHERE osm_type IS NOT NULL AND osm_id IS NOT NULL
DO UPDATE SET
    name = EXCLUDED.name,
    address = EXCLUDED.address,
    tags = EXCLUDED.tags,
    lon = EXCLUDED.lon,
    lat = EXCLUDED.lat,
    geom = EXCLUDED.geom,
    updated_at = NOW();`.trim())
  }
  lines.push('COMMIT;')
  return lines.join('\n')
}

async function main() {
  console.log('='.repeat(60))
  console.log('Wuhan GeoHub — OSM POI Importer v3 (Node.js)')
  console.log(`Import batch: ${IMPORT_BATCH}`)
  console.log('='.repeat(60))

  let totalInserted = 0

  for (const [catName, cfg] of Object.entries(CATEGORIES)) {
    console.log(`\n--- ${catName} (cat_id=${cfg.cat_id}) ---`)

    const bboxStr = `${BBOX.minLat},${BBOX.minLon},${BBOX.maxLat},${BBOX.maxLon}`

    // For large categories, query each tag group separately
    const tagGroups = cfg.split ? cfg.tags.map(t => [t]) : [cfg.tags]
    let allPois = []

    for (const tagGroup of tagGroups) {
      const unions = tagGroup.map(t => `  ${t}(${bboxStr});`).join('\n')
      const query = `[out:json][timeout:60];\n(\n${unions}\n);\nout body center;`

      let data
      try {
        data = await fetchOverpass(query)
      } catch (e) {
        console.error(`  [WARN] Overpass fetch failed for tag group: ${e.message}`)
        continue
      }

      const elements = data.elements || []
      console.log(`  Overpass returned ${elements.length} elements (tag group)`)

      for (const el of elements) {
        const osmType = el.type || 'node'
        const osmId = el.id
        if (!osmId) continue
        const p = normalise(el, cfg.cat_id, osmType, osmId)
        if (p) allPois.push(p)
      }
    }

    console.log(`  Normalised ${allPois.length} valid POIs total`)

    if (allPois.length === 0) {
      console.log('  [EMPTY] no results')
      continue
    }

    const sql = generateSQL(allPois)
    const cmd = `docker exec -i wuhan-geohub-postgis psql -U ${DB_USER} -d ${DB_NAME}`
    try {
      const result = execSync(cmd, { input: sql, encoding: 'utf-8', maxBuffer: 50 * 1024 * 1024 })
      const matches = result.match(/INSERT 0 1/g)
      const count = matches ? matches.length : 0
      console.log(`  Inserted ${count} rows`)
      totalInserted += count
    } catch (e) {
      console.error(`  [ERROR] DB insert failed: ${e.message}`)
    }
  }

  console.log(`\n${'='.repeat(60)}`)
  console.log(`TOTAL inserted: ${totalInserted} POIs`)
  console.log('Data source: OpenStreetMap contributors')
  console.log('License: ODbL 1.0')
  console.log('Attribution: © OpenStreetMap contributors')
  console.log('='.repeat(60))
}

main().catch(e => { console.error(e); process.exit(1) })
