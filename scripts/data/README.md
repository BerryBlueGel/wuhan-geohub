# District Geometry Rebuild — OSM Data Files

## Source

All 13 Wuhan district geometries were rebuilt from OpenStreetMap relations
using the Overpass API and a pure-JS polygon assembly script.

## Relation IDs (verified 2026-08-04 via Overpass name search)

| District   | adcode | OSM Relation |
|------------|--------|-------------|
| 江岸区     | 420102 | [3077255](https://www.openstreetmap.org/relation/3077255) |
| 江汉区     | 420103 | [3077256](https://www.openstreetmap.org/relation/3077256) |
| 硚口区     | 420104 | [3077257](https://www.openstreetmap.org/relation/3077257) |
| 汉阳区     | 420105 | [3076295](https://www.openstreetmap.org/relation/3076295) |
| 武昌区     | 420106 | [3076297](https://www.openstreetmap.org/relation/3076297) |
| 青山区     | 420107 | [3079613](https://www.openstreetmap.org/relation/3079613) |
| 洪山区     | 420111 | [3080399](https://www.openstreetmap.org/relation/3080399) |
| 东西湖区   | 420112 | [3076293](https://www.openstreetmap.org/relation/3076293) |
| 汉南区     | 420113 | [3076294](https://www.openstreetmap.org/relation/3076294) |
| 蔡甸区     | 420114 | [3076292](https://www.openstreetmap.org/relation/3076292) |
| 江夏区     | 420115 | [3080417](https://www.openstreetmap.org/relation/3080417) |
| 黄陂区     | 420116 | [3076296](https://www.openstreetmap.org/relation/3076296) |
| 新洲区     | 420117 | [3076298](https://www.openstreetmap.org/relation/3076298) |

## Method

1. `rel(id);out geom;` — Overpass query returning relation with embedded way
   geometries (member `{lat,lon}` coordinate arrays).
2. Pure-JS polygon assembly in `import-districts-osmtogeojson.cjs`:
   - Way fragments sorted and concatenated by shared endpoints
   - Outer/inner ring separation via point-in-polygon test
   - Polygon/MultiPolygon construction
3. PostGIS: `ST_MakeValid → ST_CollectionExtract(3) → ST_Multi`
4. District centers: `ST_PointOnSurface`

## Attribution

© OpenStreetMap contributors. Data available under the
[Open Database License (ODbL)](https://www.openstreetmap.org/copyright).

## Rebuild

To rebuild from fresh OSM data:
```bash
node scripts/import-districts-osmtogeojson.cjs
```

The script caches raw OSM JSON in `scripts/data/<district>/`. Delete
individual cache files or directories to force re-fetch.
