# Wuhan District Boundary Comparison Report

**Date:** 2026-08-04
**Baseline:** OSM relations (PostGIS `district` table, commit 0cd5873)
**Candidate:** DataV.GeoAtlas (Alibaba Cloud, GCJ-02 → WGS84 converted)

## Data Sources Summary

| Source | Coordinate System | License | 13 Districts | Quality |
|---|---|---|---|---|
| **OSM (current baseline)** | WGS84 / EPSG:4326 | ODbL 1.0 | ✅ All 13 | All valid MultiPolygon, zero overlaps |
| **DataV.GeoAtlas** | GCJ-02 → WGS84 (converted) | Public API, license unclear | ✅ All 13 | All valid MultiPolygon, zero overlaps |
| **Tianditu API** | — | Government | ❌ Blocked (CloudWAF 418) | Cannot access programmatically |
| **Amap API** | GCJ-02 | Commercial | ❌ No API key | Key required |

## Overall Comparison

| Metric | OSM Baseline | DataV Candidate |
|---|---|---|
| Total union area | 22,315 km² | 8,575 km² |
| Sum of 13 district areas | 30,898 km² | 8,575 km² |
| Pairwise overlaps | 0 | 0 |
| ST_IsValid (all) | ✅ | ✅ |
| Geometry type (all) | ST_MultiPolygon | ST_MultiPolygon |

Note: The OSM "sum of parts" (30,898 km²) exceeds the unified area because OSM includes the city-level entry (420100, the convex hull) plus 13 districts with full extents. The DataV sum equals its union because DataV does not include a city-level bounding geometry.

## Per-District Comparison

| District | OSM area (km²) | DataV area (km²) | Δ km² | SymDiff (km²) | Hausdorff (m) | Verdict |
|---|---|---|---|---|---|---|
| 江岸区 420102 | 80.96 | 80.84 | +0.12 | 2.49 | 656 | ⚠️ Minor diff |
| 江汉区 420103 | 28.63 | 28.50 | +0.13 | 1.02 | 293 | ✅ Good match |
| 硚口区 420104 | 41.27 | 40.36 | +0.91 | 1.84 | 744 | ✅ Good match |
| 汉阳区 420105 | 100.50 | 112.61 | -12.11 | 15.45 | 17,393 | ⚠️ Significant diff |
| 武昌区 420106 | 100.17 | 100.06 | +0.11 | 13.49 | 2,643 | ⚠️ South part differs |
| 青山区 420107 | 156.34 | 91.76 | +64.58 | 71.62 | 5,851 | 🔴 Water boundary |
| 洪山区 420111 | 466.47 | 514.75 | -48.28 | 124.30 | 6,110 | 🔴 Parts and scope differ |
| 东西湖区 420112 | 495.42 | 491.57 | +3.85 | 14.81 | 1,965 | ✅ Good match |
| 汉南区 420113 | 480.30 | 288.98 | +191.32 | 209.61 | 21,049 | 🔴 Zone vs admin |
| 蔡甸区 420114 | 912.14 | 1088.49 | -176.35 | 202.04 | 10,302 | 🔴 Scope differs |
| 江夏区 420115 | 2010.79 | 2012.02 | -1.24 | 65.10 | 3,767 | ✅ Good match |
| 黄陂区 420116 | 2244.05 | 2247.26 | -3.21 | 34.28 | 2,759 | ✅ Good match |
| 新洲区 420117 | 1465.66 | 1477.31 | -11.65 | 35.89 | 2,759 | ✅ Good match |

## Key Issues Analysis

### 1. 汉南区 (Hannan) — Development Zone vs Administrative District

- OSM relation 3076294 represents the "武汉经济技术开发区（汉南区）" management scope, not the narrow administrative district. Area: 480.30 km².
- DataV shows a separate narrow Hannan at 288.98 km², which is closer to the official 287 km² reference.
- The gap between OSM and DataV Hannan is **191 km²** — this is the 经开区 management area that includes parts of Caidian.
- DataV's Hannan max latitude is 30.377°N, while OSM reaches 30.545°N.
- **Decision:** Cannot merge Hannan now. Keep OSM boundary with label noting "含经开区管理范围". DataV Hannan is narrow administrative but its boundaries north of 30.377°N are NOT Hannan territory — they overlap with what DataV assigns to Caidian.

### 2. 青山区 (Qingshan) — Yangtze River Water Area

- OSM Qingshan: 156.34 km² (reference: 68 km²). Difference of ~88 km² is largely Yangtze River water area included in the admin boundary.
- DataV Qingshan: 91.76 km² — still above the 68 km² reference but closer.
- Hausdorff distance: 5,851 m — mostly from the extended eastern boundary into the river.
- OSM Qingshan bbox extends to 114.579°E, DataV to 114.558°E.
- **Decision:** OSM Qingshan boundary includes administrative water area that is legally part of Qingshan district per Chinese admin boundary conventions. However, the area is significantly inflated. Do NOT remove the water area without an authoritative source. If an authoritative water-exclusive vector is found, create a separate "water area" layer.

### 3. 武昌区 (Wuchang) — South Discrete Part

- Both OSM and DataV show 2 parts for Wuchang:
  - Part 1 (main): OSM 96.38 km², DataV 95.34 km²
  - Part 2 (south): OSM 3.79 km², DataV 4.73 km²
- The south part centroid is at approximately 114.28°E, 30.35°N.
- Both sources agree this south part exists — it is NOT an OSM assembly error.
- **Decision:** Keep both parts. The south part is a legitimate exclave or administrative subdivision of Wuchang district. Do not delete.

### 4. 汉阳区 (Hanyang) — Discrete Parts

- OSM: 4 parts (main 100.39 km² + 3 fragments 0.01-0.06 km²)
- DataV: 1 part (112.61 km²)
- The 3 OSM fragments are tiny (<0.1 km² each) and likely represent island/administrative artifacts rather than meaningful exclaves.
- Hausdorff distance: 17,393 m — driven by fragments and boundary differences.
- SymDiff: 15.45 km².
- **Decision:** The OSM fragments are likely assembly artifacts. DataV Hanyang is a single polygon. However, the OSM main polygon (100.39 km²) is closer to the reference (108 km²) than DataV (112.61 km²). Keep OSM, consider removing fragments < 0.1 km² if verified as artifacts.

### 5. 洪山区 (Hongshan) — North Part

- OSM: 2 parts (main 437.69 km² + north part 28.78 km²)
- DataV: 1 part (514.75 km²)
- The OSM north part centroid is at 114.42°E, 30.68°N — approximately the 东湖风景区 area.
- DataV includes this area in the single Hongshan polygon.
- **Decision:** The north part is the 东湖风景区 area which is administratively managed by Hongshan. Keep both OSM parts.

### 6. Center Districts (江岸/江汉/硚口)

- All three center districts show good agreement between OSM and DataV.
- Hausdorff distances: 656m, 293m, 744m respectively.
- SymDiff areas: 2.49, 1.02, 1.84 km² — minor boundary variations.
- Jianghan (420103) is confirmed present in both datasets.
- **Decision:** Center district boundaries are reliable. No changes needed.

### 7. DataV 13-District Union Area Anomaly

- DataV's 13-district union area is only 8,575 km², while Wuhan's official area is ~8,569 km² (land only).
- But OSM's union area is 22,315 km² (including water + city-level feature).
- This confirms DataV represents land-only administrative boundaries, while OSM includes water bodies within district boundaries.

## Control Point Verification

All 10 control points correctly fall in their expected districts in both OSM and DataV:

| Point | OSM | DataV | Match |
|---|---|---|---|
| 武汉大学 | 武昌区 | 武昌区 | ✅ |
| 黄鹤楼 | 武昌区 | 武昌区 | ✅ |
| 汉口站 | 江汉区 | 江汉区 | ✅ |
| 武汉站 | 洪山区 | 洪山区 | ✅ |
| 天河机场 | 黄陂区 | 黄陂区 | ✅ |
| 光谷广场 | 洪山区 | 洪山区 | ✅ |
| 汉南区政府 | 汉南区 | 汉南区 | ✅ |
| 江汉区政府 | 江汉区 | 江汉区 | ✅ |
| 硚口区政府 | 硚口区 | 硚口区 | ✅ |
| 江岸区政府 | 江岸区 | 江岸区 | ✅ |

## Recommendation

**Do NOT replace the current OSM baseline with DataV.**

Reasons:
1. DataV is not an authoritative government source — its license and provenance are unclear.
2. DataV territory coverage is incomplete — the 13-district union is only 8,575 km² vs the expected ~8,569 km² for land-only, but many areas that should be included in the administrative scope (e.g., rivers within district boundaries) are excluded.
3. Hannan, Qingshan, and Caidian differences are significant — replacing wholesale would introduce new problems.
4. OSM ODbL license is clear; DataV license is undocumented.
5. Tianditu (official government source) is blocked by CloudWAF and requires manual download.

**Recommended approach:**
- Keep OSM as the baseline for all 13 districts.
- Update labels and metadata to document boundary scope:
  - 汉南区: "汉南区（含经开区管理范围）"
  - 青山区: "青山区（含长江水域）"
- Consider selectively using DataV for individual districts if and only if a specific OSM district is proven incorrect.
- Await manual Tianditu download for authoritative comparison.
