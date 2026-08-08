#!/usr/bin/env node
/**
 * find-osm-relations.cjs
 *
 * Query Overpass to find the correct OSM relation IDs for all 13 Wuhan
 * districts by name.
 *
 * Each query: rel[name="<name>"][admin_level=6];out ids;
 *
 * Output: a JSON map of name → relation ID.
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const OVERPASS = 'https://overpass-api.de/api/interpreter';

const NAMES = [
  '江岸区', '江汉区', '硚口区', '汉阳区', '武昌区',
  '青山区', '洪山区', '东西湖区', '汉南区', '蔡甸区',
  '江夏区', '黄陂区', '新洲区',
];

// Also try alternate names
const ALT_NAMES = {
  '汉南区': ['武汉经济技术开发区（汉南区）', '汉南区'],
};

async function main() {
  const result = {};

  for (const name of NAMES) {
    console.log(`\n${name}...`);
    const queries = [name, ...(ALT_NAMES[name] || [])];

    let found = false;
    for (const q of queries) {
      if (found) break;
      const overpassQ = `[out:json][timeout:30];rel[name="${q}"][admin_level=6];out ids;`;
      const url = OVERPASS + '?data=' + encodeURIComponent(overpassQ);

      try {
        const raw = execSync(
          `curl -s --max-time 40 --connect-timeout 15 "${url}"`,
          { encoding: 'utf-8', maxBuffer: 1024 * 1024 }
        );

        if (raw.startsWith('<?xml') || raw.startsWith('<html')) {
          const isRateLimit = raw.includes('rate_limited');
          console.log(`  ${isRateLimit ? 'RATE LIMITED' : 'XML/HTML error'} for "${q}"`);
          if (isRateLimit) {
            // Longer wait for rate limit
            console.log('  Waiting 20s for rate limit...');
            await new Promise(r => setTimeout(r, 20000));
          }
          continue;
        }

        const data = JSON.parse(raw);
        const rels = (data.elements || []).filter(e => e.type === 'relation');
        if (rels.length > 0) {
          console.log(`  Found: ${rels.map(r => r.id).join(', ')} (query: "${q}")`);
          result[name] = rels.map(r => r.id);
          found = true;
        } else {
          console.log(`  No results for "${q}"`);
        }
      } catch (e) {
        console.log(`  Error for "${q}": ${e.message}`);
        // If rate limited, wait
        if (e.message?.includes('rate_limited') || e.message?.includes('xml')) {
          console.log('  Waiting 20s...');
          await new Promise(r => setTimeout(r, 20000));
        }
      }
    }

    if (!found) {
      console.log(`  NOT FOUND`);
      result[name] = [];
    }

    // Respect rate limits
    await new Promise(r => setTimeout(r, 3000));
  }

  const outPath = path.join(__dirname, 'data', 'osm-relation-ids.json');
  fs.writeFileSync(outPath, JSON.stringify(result, null, 2), 'utf-8');
  console.log(`\nSaved to: ${outPath}`);
  console.log(JSON.stringify(result, null, 2));
}

main().catch(e => { console.error(e); process.exit(1); });
