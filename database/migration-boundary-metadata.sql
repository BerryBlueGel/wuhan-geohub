-- ============================================================
-- Migration: Add boundary metadata columns to district table
-- Date: 2026-08-04
-- Idempotent: uses IF NOT EXISTS and WHERE clauses.
-- MUST run in a single transaction.
-- ============================================================

BEGIN;

-- 1. Add metadata columns (idempotent)
ALTER TABLE district ADD COLUMN IF NOT EXISTS reference_area_km2 DOUBLE PRECISION;
ALTER TABLE district ADD COLUMN IF NOT EXISTS data_source        VARCHAR(256);
ALTER TABLE district ADD COLUMN IF NOT EXISTS boundary_scope    VARCHAR(64);
ALTER TABLE district ADD COLUMN IF NOT EXISTS source_date       VARCHAR(32);
ALTER TABLE district ADD COLUMN IF NOT EXISTS osm_relation_id   BIGINT;

COMMENT ON COLUMN district.reference_area_km2 IS '公认参考面积 (km²)，独立于ST_Area计算结果';
COMMENT ON COLUMN district.data_source IS '数据来源，如 OSM relation 3076294';
COMMENT ON COLUMN district.boundary_scope IS '边界口径: standard_administrative | development_zone_inclusive | standard_administrative_with_waters';
COMMENT ON COLUMN district.source_date IS '数据获取日期，如 2026-08';
COMMENT ON COLUMN district.osm_relation_id IS 'OSM relation ID';

-- 2. Populate metadata for all 13 districts
-- Each UPDATE is idempotent — the WHERE clause ensures only rows
-- with the matching adcode are touched.

-- 江岸区 (420102)
UPDATE district SET
    data_source      = 'OSM relation 3077255',
    boundary_scope   = 'standard_administrative',
    source_date      = '2026-08',
    osm_relation_id  = 3077255,
    reference_area_km2 = 70.0
WHERE adcode = 420102;

-- 江汉区 (420103)
UPDATE district SET
    data_source      = 'OSM relation 3077256',
    boundary_scope   = 'standard_administrative',
    source_date      = '2026-08',
    osm_relation_id  = 3077256,
    reference_area_km2 = 28.0
WHERE adcode = 420103;

-- 硚口区 (420104)
UPDATE district SET
    data_source      = 'OSM relation 3077257',
    boundary_scope   = 'standard_administrative',
    source_date      = '2026-08',
    osm_relation_id  = 3077257,
    reference_area_km2 = 42.0
WHERE adcode = 420104;

-- 汉阳区 (420105)
UPDATE district SET
    data_source      = 'OSM relation 3076295',
    boundary_scope   = 'standard_administrative',
    source_date      = '2026-08',
    osm_relation_id  = 3076295,
    reference_area_km2 = 108.0
WHERE adcode = 420105;

-- 武昌区 (420106)
UPDATE district SET
    data_source      = 'OSM relation 3076297',
    boundary_scope   = 'standard_administrative',
    source_date      = '2026-08',
    osm_relation_id  = 3076297,
    reference_area_km2 = 87.0
WHERE adcode = 420106;

-- 青山区 (420107) — OSM area ~156km² vs reference ~68km²
UPDATE district SET
    data_source      = 'OSM relation 3079613',
    boundary_scope   = 'standard_administrative_with_waters',
    source_date      = '2026-08',
    osm_relation_id  = 3079613,
    reference_area_km2 = 68.0
WHERE adcode = 420107;

-- 洪山区 (420111)
UPDATE district SET
    data_source      = 'OSM relation 3080399',
    boundary_scope   = 'standard_administrative',
    source_date      = '2026-08',
    osm_relation_id  = 3080399,
    reference_area_km2 = 570.0
WHERE adcode = 420111;

-- 东西湖区 (420112)
UPDATE district SET
    data_source      = 'OSM relation 3076293',
    boundary_scope   = 'standard_administrative',
    source_date      = '2026-08',
    osm_relation_id  = 3076293,
    reference_area_km2 = 495.0
WHERE adcode = 420112;

-- 汉南区 (420113) — OSM relation 3076294 = 武汉经济技术开发区管理范围
UPDATE district SET
    data_source      = 'OSM relation 3076294',
    boundary_scope   = 'development_zone_inclusive',
    source_date      = '2026-08',
    osm_relation_id  = 3076294,
    reference_area_km2 = 287.0
WHERE adcode = 420113;

-- 蔡甸区 (420114)
UPDATE district SET
    data_source      = 'OSM relation 3076292',
    boundary_scope   = 'standard_administrative',
    source_date      = '2026-08',
    osm_relation_id  = 3076292,
    reference_area_km2 = 1100.0
WHERE adcode = 420114;

-- 江夏区 (420115)
UPDATE district SET
    data_source      = 'OSM relation 3080417',
    boundary_scope   = 'standard_administrative',
    source_date      = '2026-08',
    osm_relation_id  = 3080417,
    reference_area_km2 = 2009.0
WHERE adcode = 420115;

-- 黄陂区 (420116)
UPDATE district SET
    data_source      = 'OSM relation 3076296',
    boundary_scope   = 'standard_administrative',
    source_date      = '2026-08',
    osm_relation_id  = 3076296,
    reference_area_km2 = 2261.0
WHERE adcode = 420116;

-- 新洲区 (420117)
UPDATE district SET
    data_source      = 'OSM relation 3076298',
    boundary_scope   = 'standard_administrative',
    source_date      = '2026-08',
    osm_relation_id  = 3076298,
    reference_area_km2 = 1500.0
WHERE adcode = 420117;

COMMIT;
