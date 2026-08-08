#!/usr/bin/env node
/**
 * fetch-district.cjs <adcode|name> [--dry-run]
 *
 * Fetch ONE Wuhan district from OSM Overpass using rel(id);(._;>>;);out;
 * and convert to GeoJSON via osmtogeojson.
 *
 * Saves raw OSM JSON and derived GeoJSON to scripts/data/<name>/
 */
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const osmtogeojson = require('osmtogeojson');

const DISTRICTS = {
  '420102': { name: '江岸区',   osmRelId: 3347562 },
  '420103': { name: '江汉区',   osmRelId: 3347563 },
  '420104': { name: '硚口区',   osmRelId: 3347565 },
  '420105': { name: '汉阳区',   osmRelId: 3347078 },
  '420106': { name: '武昌区',   osmRelId: 3347571 },
  '420107': { name: '青山区',   osmRelId: 3347576 },
  '420111': { name: '洪山区',   osmRelId: 3347586 },
  '420112': { name: '东西湖区', osmRelId: 3349466 },
  '420113': { name: '汉南区',   osmRelId: 3076294 },
  '420114': { name: '蔡甸区',   osmRelId: 3347597 },
  '420115': { name: '江夏区',   osmRelId: 3347609 },
  '420116': { name: '黄陂区',   osmRelId: 3222446 },
  '420117': { name: '新洲区',   osmRelId: 3349465 },
  '江岸区':   { name: '江岸区',   osmRelId: 3347562 },
  '江汉区':   { name: '江汉区',   osmRelId: 3347563 },
  '硚口区':   { name: '硚口区',   osmRelId: 3347565 },
  '汉阳区':   { name: '汉阳区',   osmRelId: 3347078 },
  '武昌区':   { name: '武昌区',   osmRelId: 3347571 },
  '青山区':   { name: '青山区',   osmRelId: 3347576 },
  '洪山区':   { name: '洪山区',   osmRelId: 3347586 },
  '东西湖区': { name: '东西湖区', osmRelId: 3349466 },
  '汉南区':   { name: '汉南区',   osmRelId: 3076294 },
  '蔡甸区':   { name: '蔡甸区',   osmRelId: 3347597 },
  '江夏区':   { name: '江夏区',   osmRelId: 3347609 },
  '黄陂区':   { name: '黄陂区',   osmRelId: 3222446 },
  '新洲区':   { name: '新洲区',   osmRelId: 3349465 },
};

const key = process.argv[2];
if (!key || !DISTRICTS[key]) {
  console.error('Usage: node fetch-district.cjs <adcode|name> [--dry-run]');
  console.error('Available:');
  for (const [k, v] of Object.entries(DISTRICTS)) {
    if (k.length === 6) console.error(`  ${k} = ${v.name}`);
  }
  process.exit(1);
}

const DRY_RUN = process.argv.includes('--dry-run');
const dist = DISTRICTS[key];
const dataDir = path.join(__dirname, 'data', dist.name);
fs.mkdirSync(dataDir, { recursive: true });

const OVERPASS_URLS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.openstreetmap.fr/api/interpreter',
];

async function main() {
  // Phase 1: Fetch OSM data
  // Use (._;>>;);out; — get the relation plus all member ways plus all their nodes
  // Big timeout for large relations
  const query = `[out:json][timeout:600];rel(${dist.osmRelId});(._;>>;);out;`;
  const encoded = encodeURIComponent(query);

  let osmRaw = null;
  for (const server of OVERPASS_URLS) {
    const url = `${server}?data=${encoded}`;
    console.log(`Fetching from ${server.split('//')[1].split('/')[0]}...`);

    try {
      osmRaw = execSync(
        `curl -s --max-time 660 --connect-timeout 60 "${url}"`,
        { encoding: 'utf-8', maxBuffer: 300 * 1024 * 1024, timeout: 720000 }
      );

      if (osmRaw.trim().length === 0) {
        console.error('  Empty response');
        continue;
      }
      if (osmRaw.startsWith('<?xml') || osmRaw.startsWith('<html')) {
        const preview = osmRaw.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200);
        console.error(`  XML/HTML: ${preview}`);
        continue;
      }

      const parsed = JSON.parse(osmRaw);
      console.log(`  Got ${parsed.elements.length} elements`);
      break;
    } catch (e) {
      console.error(`  Failed: ${e.message}`);
    }
  }

  if (!osmRaw) {
    console.error('All servers failed.');
    process.exit(1);
  }

  // Save raw OSM
  const osmPath = path.join(dataDir, `${dist.name}_osm.json`);
  fs.writeFileSync(osmPath, osmRaw, 'utf-8');
  console.log(`Raw OSM: ${osmPath} (${(osmRaw.length / 1024 / 1024).toFixed(2)} MB)`);

  if (DRY_RUN) {
    console.log('--dry-run: stopping here.');
    return;
  }

  // Phase 2: Convert with osmtogeojson
  const osmData = JSON.parse(osmRaw);
  const geojson = osmtogeojson(osmData, { flatProperties: true });
  console.log(`GeoJSON features: ${geojson.features.length}`);

  // Find the boundary feature
  let feature = null;
  for (const f of geojson.features) {
    if (parseInt(f.properties?.id) === dist.osmRelId &&
        (f.geometry?.type === 'Polygon' || f.geometry?.type === 'MultiPolygon')) {
      feature = f;
      break;
    }
  }
  if (!feature) {
    // Fallback: admin boundary
    const adminFeatures = geojson.features.filter(f => {
      const p = f.properties || {};
      return p.boundary === 'administrative' && String(p.admin_level) === '6' &&
             (f.geometry?.type === 'Polygon' || f.geometry?.type === 'MultiPolygon');
    });
    if (adminFeatures.length > 0) {
      feature = adminFeatures.reduce((a, b) =>
        JSON.stringify(a.geometry.coordinates).length > JSON.stringify(b.geometry.coordinates).length ? a : b
      );
    } else {
      // Last resort: any polygon
      const polys = geojson.features.filter(f =>
        f.geometry?.type === 'Polygon' || f.geometry?.type === 'MultiPolygon'
      );
      if (polys.length > 0) {
        feature = polys.reduce((a, b) =>
          JSON.stringify(a.geometry.coordinates).length > JSON.stringify(b.geometry.coordinates).length ? a : b
        );
      } else {
        console.error('No polygon features found!');
        process.exit(1);
      }
    }
  }

  // Convert to MultiPolygon
  let mp;
  if (feature.geometry.type === 'MultiPolygon') {
    mp = feature.geometry;
  } else if (feature.geometry.type === 'Polygon') {
    mp = { type: 'MultiPolygon', coordinates: [feature.geometry.coordinates] };
  } else {
    console.error(`Unexpected geometry type: ${feature.geometry.type}`);
    process.exit(1);
  }

  // Validate coordinate bounds (Wuhan: ~113.5-115.5, 29.5-31.5)
  let minLon = Infinity, maxLon = -Infinity, minLat = Infinity, maxLat = -Infinity;
  for (const poly of mp.coordinates) {
    for (const ring of poly) {
      for (const [lon, lat] of ring) {
        minLon = Math.min(minLon, lon); maxLon = Math.max(maxLon, lon);
        minLat = Math.min(minLat, lat); maxLat = Math.max(maxLat, lat);
      }
    }
  }

  console.log(`Type: ${mp.type}`);
  console.log(`Polygons: ${mp.coordinates.length}`);
  let totalRings = 0, totalPts = 0;
  for (const poly of mp.coordinates) {
    totalRings += poly.length;
    for (const ring of poly) totalPts += ring.length;
  }
  console.log(`Rings: ${totalRings}, Points: ${totalPts}`);
  console.log(`Bounds: [${minLon.toFixed(4)}, ${minLat.toFixed(4)}] to [${maxLon.toFixed(4)}, ${maxLat.toFixed(4)}]`);

  if (minLon < 113 || maxLon > 116 || minLat < 29 || maxLat > 32) {
    console.error(`WARNING: coordinates outside Wuhan range!`);
  }

  // Save GeoJSON
  const geojsonOut = {
    type: 'Feature',
    properties: { adcode: key, name: dist.name, osmRelId: dist.osmRelId },
    geometry: mp,
  };
  const geoPath = path.join(dataDir, `${dist.name}.geojson`);
  fs.writeFileSync(geoPath, JSON.stringify(geojsonOut), 'utf-8');
  console.log(`GeoJSON: ${geoPath} (${(JSON.stringify(mp).length / 1024).toFixed(1)} KB)`);
}

main().catch(e => { console.error('Fatal:', e); process.exit(1); });
