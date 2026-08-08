#!/usr/bin/env node
/**
 * import-districts-osmtogeojson.cjs
 *
 * Rebuild Wuhan district geometries from OSM Overpass.
 *
 * Pure JS polygon assembly — NO osmtogeojson dependency:
 *   1. rel(id);out geom; → member ways with embedded geometry [{lat,lon}]
 *   2. Collect & sort outer/inner way fragments by shared endpoints
 *   3. Assemble Polygon/MultiPolygon → GeoJSON → PostGIS
 *
 * Usage: node scripts/import-districts-osmtogeojson.cjs [--dry-run] [--resume=N]
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const DRY_RUN = process.argv.includes('--dry-run');
const RESUME = parseInt(process.argv.find(a => a.startsWith('--resume='))?.split('=')[1] || '0', 10);

const SCRIPT_DIR = __dirname;
const DATA_DIR = path.join(SCRIPT_DIR, 'data');

// Correct OSM relation IDs (verified 2026-08-04)
const DISTRICTS = [
  { adcode: 420102, name: '江岸区',   osmRelId: 3077255 },
  { adcode: 420103, name: '江汉区',   osmRelId: 3077256 },
  { adcode: 420104, name: '硚口区',   osmRelId: 3077257 },
  { adcode: 420105, name: '汉阳区',   osmRelId: 3076295 },
  { adcode: 420106, name: '武昌区',   osmRelId: 3076297 },
  { adcode: 420107, name: '青山区',   osmRelId: 3079613 },
  { adcode: 420111, name: '洪山区',   osmRelId: 3080399 },
  { adcode: 420112, name: '东西湖区', osmRelId: 3076293 },
  { adcode: 420113, name: '汉南区',   osmRelId: 3076294 },
  { adcode: 420114, name: '蔡甸区',   osmRelId: 3076292 },
  { adcode: 420115, name: '江夏区',   osmRelId: 3080417 },
  { adcode: 420116, name: '黄陂区',   osmRelId: 3076296 },
  { adcode: 420117, name: '新洲区',   osmRelId: 3076298 },
];

// Overpass servers
const SERVERS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.openstreetmap.fr/api/interpreter',
];

// ============================================================
// OSM geometry helpers — {lat,lon} → [lon,lat]
// ============================================================
function osmPtToLonLat(pt) {
  return [pt.lon, pt.lat];
}

function ptsEqual(a, b, tol = 1e-7) {
  return Math.abs(a[0] - b[0]) < tol && Math.abs(a[1] - b[1]) < tol;
}

/**
 * Sort way fragments into continuous rings by matching endpoints.
 * Returns array of rings, each ring is a single closed polygon ring.
 */
function assembleRings(ways) {
  if (ways.length === 0) return [];

  // Convert each way to lon/lat point array
  let fragments = ways.map(w => {
    const geom = w.geometry;
    if (!geom || geom.length < 2) return null;
    return {
      points: geom.map(osmPtToLonLat),
      ref: w.ref,
    };
  }).filter(Boolean);

  if (fragments.length === 0) return [];

  const rings = [];
  const used = new Set();

  while (used.size < fragments.length) {
    // Find an unused fragment to start a ring
    let startIdx = -1;
    for (let i = 0; i < fragments.length; i++) {
      if (!used.has(i)) { startIdx = i; break; }
    }
    if (startIdx === -1) break;

    used.add(startIdx);
    let current = [...fragments[startIdx].points];
    let head = current[current.length - 1];
    const tail = current[0];
    let changed = true;

    // Iteratively snap fragments to the head or tail
    while (changed) {
      changed = false;
      for (let i = 0; i < fragments.length; i++) {
        if (used.has(i)) continue;
        const frag = fragments[i].points;
        const fHead = frag[frag.length - 1];
        const fTail = frag[0];

        if (ptsEqual(head, fTail)) {
          // Snap to head: current + frag
          current = current.concat(frag.slice(1));
          head = current[current.length - 1];
          used.add(i);
          changed = true;
        } else if (ptsEqual(head, fHead)) {
          // Snap reversed to head
          current = current.concat(frag.slice(0, -1).reverse());
          head = current[current.length - 1];
          used.add(i);
          changed = true;
        } else if (ptsEqual(tail, fHead)) {
          // Snap to tail: frag + current
          current = frag.concat(current.slice(1));
          // tail moves
          used.add(i);
          changed = true;
        } else if (ptsEqual(tail, fTail)) {
          // Snap reversed to tail
          current = frag.slice().reverse().concat(current.slice(1));
          used.add(i);
          changed = true;
        }
      }
    }

    // Close the ring if not already closed
    const first = current[0];
    const last = current[current.length - 1];
    if (!ptsEqual(first, last, 1e-6)) {
      current.push([...first]);
    }

    rings.push(current);
  }

  return rings;
}

/**
 * Separate rings into outer (CCW, largest area) and inner (CW, holes).
 * Uses signed area to determine winding order.
 */
function signedArea(ring) {
  let area = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    area += (ring[i + 1][0] - ring[i][0]) * (ring[i + 1][1] + ring[i][1]);
  }
  return area / 2;
}

function ringArea(ring) {
  return Math.abs(signedArea(ring));
}

/**
 * Build Polygon/MultiPolygon from sorted rings.
 * Outer rings have negative signed area in lon/lat (clockwise in screen coords).
 * Inner rings (holes) have positive signed area.
 *
 * Actually: in standard [lon,lat] with lon=x, lat=y, a CCW ring has negative
 * signed area. But we just use absolute area to assign holes to the enclosing
 * outer ring.
 */
function buildPolygon(outerRings, innerRings) {
  if (outerRings.length === 0) return null;

  if (outerRings.length === 1 && innerRings.length === 0) {
    // Simple polygon
    return {
      type: 'Polygon',
      coordinates: [outerRings[0].map(p => [p[0], p[1]])],
    };
  }

  // For each inner ring, find which outer ring contains it
  const assignment = new Map(); // inner index → outer index
  for (let i = 0; i < innerRings.length; i++) {
    const inner = innerRings[i];
    const innerPt = inner[0]; // a point on the inner ring
    let bestOuter = -1;
    let bestArea = Infinity;

    for (let j = 0; j < outerRings.length; j++) {
      const outer = outerRings[j];
      if (pointInPolygon(innerPt, outer)) {
        const area = ringArea(outer);
        if (area < bestArea) {
          bestArea = area;
          bestOuter = j;
        }
      }
    }
    assignment.set(i, bestOuter);
  }

  if (outerRings.length === 1) {
    // Single outer ring with holes
    const coords = [outerRings[0].map(p => [p[0], p[1]])];
    for (let i = 0; i < innerRings.length; i++) {
      if (assignment.get(i) === 0) {
        coords.push(innerRings[i].map(p => [p[0], p[1]]));
      }
    }
    return { type: 'Polygon', coordinates: coords };
  }

  // MultiPolygon: multiple outer rings, each with their inner rings
  const polygons = [];
  for (let j = 0; j < outerRings.length; j++) {
    const polyCoords = [outerRings[j].map(p => [p[0], p[1]])];
    for (let i = 0; i < innerRings.length; i++) {
      if (assignment.get(i) === j) {
        polyCoords.push(innerRings[i].map(p => [p[0], p[1]]));
      }
    }
    polygons.push(polyCoords);
  }

  return {
    type: 'MultiPolygon',
    coordinates: polygons,
  };
}

/**
 * Point-in-polygon test (ray casting).
 */
function pointInPolygon(pt, ring) {
  const [x, y] = pt;
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], yi = ring[i][1];
    const xj = ring[j][0], yj = ring[j][1];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

// ============================================================
// Fetch from Overpass
// ============================================================
function fetchRelation(relId, name, dataDir) {
  const osmPath = path.join(dataDir, `${name}_osm.json`);

  // Use cache
  if (fs.existsSync(osmPath)) {
    try {
      const cached = JSON.parse(fs.readFileSync(osmPath, 'utf-8'));
      const rel = cached.elements?.find?.(e => e.type === 'relation' && e.id === relId);
      if (rel && rel.members) {
        const outerWays = rel.members.filter(m => m.role === 'outer' && m.geometry);
        if (outerWays.length > 0) {
          console.log(`  Cache: ${outerWays.length} outer ways`);
          return cached;
        }
      }
      console.log(`  Cache invalid, re-fetching...`);
    } catch {}
  }

  // rel(id);out geom; — single element with embedded way geometries
  const query = `[out:json][timeout:600];rel(${relId});out geom;`;
  const encoded = encodeURIComponent(query);

  for (const server of SERVERS) {
    const url = `${server}?data=${encoded}`;
    console.log(`  ${server.split('//')[1].split('/')[0]}...`);

    try {
      const raw = execSync(
        `curl -s --max-time 660 --connect-timeout 30 --compressed "${url}"`,
        { encoding: 'utf-8', maxBuffer: 500 * 1024 * 1024, timeout: 720000 }
      );

      if (!raw || raw.trim().length === 0) continue;
      if (raw.startsWith('<?xml') || raw.startsWith('<html')) {
        const msg = raw.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 150);
        console.error(`    ${msg}`);
        continue;
      }

      const data = JSON.parse(raw);
      const rel = data.elements?.find?.(e => e.type === 'relation' && e.id === relId);
      if (!rel || !rel.members) {
        console.error(`    No relation or members`);
        continue;
      }

      const outerWays = rel.members.filter(m => m.role === 'outer' && m.geometry);
      if (outerWays.length === 0) {
        console.error(`    No outer ways with geometry`);
        continue;
      }

      console.log(`    ${rel.members.length} members, ${outerWays.length} outer ways`);
      fs.writeFileSync(osmPath, JSON.stringify(data), 'utf-8');
      return data;
    } catch (e) {
      console.error(`    ${e.message}`);
    }
  }

  return null;
}

/**
 * Process an OSM relation into a GeoJSON MultiPolygon.
 */
function processRelation(osmData, relId) {
  const rel = osmData.elements?.find?.(e => e.type === 'relation' && e.id === relId);
  if (!rel || !rel.members) return null;

  const outerWays = rel.members.filter(m => m.role === 'outer' && m.geometry && m.geometry.length >= 2);
  const innerWays = rel.members.filter(m => m.role === 'inner' && m.geometry && m.geometry.length >= 2);

  if (outerWays.length === 0) return null;

  const outerRings = assembleRings(outerWays);
  const innerRings = assembleRings(innerWays);

  // Sort outer rings by area (largest first — likely the main polygon)
  outerRings.sort((a, b) => ringArea(b) - ringArea(a));

  return buildPolygon(outerRings, innerRings);
}

/**
 * Validate the geometry.
 */
function validate(geom, name) {
  // Flatten to check bounds
  let minLon = Infinity, maxLon = -Infinity, minLat = Infinity, maxLat = -Infinity;
  let totalPts = 0, totalRings = 0;

  function walk(coords) {
    if (!Array.isArray(coords)) return;
    if (coords.length > 0 && typeof coords[0] === 'number' && typeof coords[1] === 'number') {
      // Leaf point
      totalPts++;
      minLon = Math.min(minLon, coords[0]);
      maxLon = Math.max(maxLon, coords[0]);
      minLat = Math.min(minLat, coords[1]);
      maxLat = Math.max(maxLat, coords[1]);
      return;
    }
    // Nested array
    totalRings++;
    for (const sub of coords) walk(sub);
  }

  walk(geom.coordinates);

  const inWuhan = minLon >= 113 && maxLon <= 116 && minLat >= 29 && maxLat <= 32;
  return {
    valid: inWuhan,
    type: geom.type,
    polygons: geom.type === 'MultiPolygon' ? geom.coordinates.length : 1,
    rings: totalRings,
    points: totalPts,
    bounds: { minLon, maxLon, minLat, maxLat },
    error: inWuhan ? null : `Bounds outside Wuhan: [${minLon.toFixed(4)},${minLat.toFixed(4)}]`,
  };
}

function generateSQL(adcode, name, geom) {
  const gj = JSON.stringify(geom).replace(/'/g, "''");
  return [
    `-- ${name} (adcode ${adcode})`,
    `UPDATE district SET`,
    `  geom = ST_Multi(ST_CollectionExtract(ST_MakeValid(ST_SetSRID(ST_GeomFromGeoJSON('${gj}'), 4326)), 3)),`,
    `  center_lon = ST_X(ST_PointOnSurface(ST_Multi(ST_CollectionExtract(ST_MakeValid(ST_SetSRID(ST_GeomFromGeoJSON('${gj}'), 4326)), 3)))),`,
    `  center_lat = ST_Y(ST_PointOnSurface(ST_Multi(ST_CollectionExtract(ST_MakeValid(ST_SetSRID(ST_GeomFromGeoJSON('${gj}'), 4326)), 3)))),`,
    `  updated_at = NOW()`,
    `WHERE adcode = ${adcode};`,
  ].join('\n');
}

// ============================================================
// Main
// ============================================================
async function main() {
  const results = [];
  const failures = [];

  for (let i = RESUME; i < DISTRICTS.length; i++) {
    const dist = DISTRICTS[i];
    console.log(`\n[${i + 1}/${DISTRICTS.length}] ${dist.name} (adcode ${dist.adcode}, rel ${dist.osmRelId})`);

    const distDir = path.join(DATA_DIR, dist.name);
    fs.mkdirSync(distDir, { recursive: true });

    const osmData = fetchRelation(dist.osmRelId, dist.name, distDir);
    if (!osmData) { failures.push(dist.name); continue; }

    const geom = processRelation(osmData, dist.osmRelId);
    if (!geom) {
      console.error(`  FAILED: could not build polygon`);
      failures.push(dist.name);
      continue;
    }

    const v = validate(geom, dist.name);
    if (!v.valid) {
      console.error(`  FAILED: ${v.error}`);
      failures.push(dist.name);
      continue;
    }

    // Save individual GeoJSON
    const geoPath = path.join(distDir, `${dist.name}.geojson`);
    fs.writeFileSync(geoPath, JSON.stringify({
      type: 'Feature',
      properties: { adcode: dist.adcode, name: dist.name, osmRelId: dist.osmRelId },
      geometry: geom,
    }), 'utf-8');

    console.log(`  ${v.type}: ${v.polygons} polygons, ${v.rings} rings, ${v.points} pts`);
    console.log(`  Bounds: [${v.bounds.minLon.toFixed(4)},${v.bounds.minLat.toFixed(4)}] to [${v.bounds.maxLon.toFixed(4)},${v.bounds.maxLat.toFixed(4)}]`);
    results.push({ ...dist, geom });

    if (i < DISTRICTS.length - 1) await new Promise(r => setTimeout(r, 1500));
  }

  console.log(`\n${'='.repeat(60)}`);
  console.log(`Built: ${results.length}/${DISTRICTS.length}`);
  if (failures.length > 0) {
    console.error(`FAILURES: ${failures.join(', ')}`);
    if (!DRY_RUN) { console.error('Aborting.'); process.exit(1); }
  }

  if (results.length === 0) { console.error('Nothing to import.'); process.exit(1); }

  // SQL
  const sqlLines = [
    '-- Wuhan District Geometry Rebuild (pure JS assembly)',
    `-- Generated: ${new Date().toISOString()}`,
    '--',
    'BEGIN;',
  ];
  for (const r of results) {
    sqlLines.push('');
    sqlLines.push(generateSQL(r.adcode, r.name, r.geom));
  }
  sqlLines.push('');
  sqlLines.push('COMMIT;');

  const sqlText = sqlLines.join('\n');
  const sqlPath = path.join(SCRIPT_DIR, 'district-rebuild-20260804.sql');
  fs.writeFileSync(sqlPath, sqlText, 'utf-8');
  console.log(`SQL: ${sqlPath} (${(sqlText.length / 1024).toFixed(0)} KB)`);

  // Combined GeoJSON
  const fcPath = path.join(SCRIPT_DIR, 'district-rebuild-20260804.geojson');
  fs.writeFileSync(fcPath, JSON.stringify({
    type: 'FeatureCollection',
    features: results.map(r => ({
      type: 'Feature',
      properties: { adcode: r.adcode, name: r.name, osmRelId: r.osmRelId },
      geometry: r.geom,
    })),
  }), 'utf-8');
  console.log(`GeoJSON: ${fcPath} (${(fs.statSync(fcPath).size / 1024 / 1024).toFixed(2)} MB)`);

  if (DRY_RUN) {
    console.log('\n--dry-run: SQL not executed.');
    return;
  }

  console.log('\nImporting to PostGIS...');
  try {
    execSync('docker exec -i wuhan-geohub-postgis psql -U geohub -d wuhan_geohub', {
      input: sqlText,
      encoding: 'utf-8',
      maxBuffer: 100 * 1024 * 1024,
    });
    console.log('Done.');
  } catch (e) {
    console.error('DB error:', e.message);
    if (e.stdout) console.error('stdout:', e.stdout?.slice(0, 500));
    if (e.stderr) console.error('stderr:', e.stderr?.slice(0, 500));
    process.exit(1);
  }
}

main().catch(e => { console.error('Fatal:', e); process.exit(1); });
