-- ============================================================
-- Wuhan GeoHub — Database Schema
-- PostgreSQL 16 + PostGIS 3.4
-- ============================================================

BEGIN;

-- Enable PostGIS extension
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS postgis_topology;

-- ============================================================
-- District (武汉行政区)
-- ============================================================
CREATE TABLE IF NOT EXISTS district (
    id          SERIAL PRIMARY KEY,
    adcode      INTEGER NOT NULL UNIQUE,
    name        VARCHAR(64) NOT NULL,
    level       VARCHAR(16) NOT NULL DEFAULT 'district',  -- district | city
    center_lon  DOUBLE PRECISION,
    center_lat  DOUBLE PRECISION,
    area_km2    DOUBLE PRECISION,
    reference_area_km2 DOUBLE PRECISION,
    data_source VARCHAR(256),
    boundary_scope VARCHAR(64),
    source_date VARCHAR(32),
    osm_relation_id BIGINT,
    geom        geometry(MultiPolygon, 4326) NOT NULL,
    created_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

COMMENT ON TABLE district IS '武汉行政区划表';
COMMENT ON COLUMN district.adcode IS '行政区划代码 (ADCODE)';
COMMENT ON COLUMN district.level IS '行政级别: city | district';
COMMENT ON COLUMN district.center_lon IS '行政中心经度';
COMMENT ON COLUMN district.center_lat IS '行政中心纬度';

-- ============================================================
-- POI Category (POI 分类)
-- ============================================================
CREATE TABLE IF NOT EXISTS poi_category (
    id          SERIAL PRIMARY KEY,
    code        VARCHAR(32) NOT NULL UNIQUE,
    name        VARCHAR(64) NOT NULL,
    name_en     VARCHAR(64),
    color       VARCHAR(8) NOT NULL DEFAULT '#3388ff',
    icon        VARCHAR(32),
    description TEXT,
    sort_order  INTEGER DEFAULT 0
);

COMMENT ON TABLE poi_category IS 'POI 分类表';

-- ============================================================
-- POI (兴趣点)
-- ============================================================
CREATE TABLE IF NOT EXISTS poi (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(256) NOT NULL,
    category_id INTEGER NOT NULL REFERENCES poi_category(id),
    address     VARCHAR(512),
    district_id INTEGER REFERENCES district(id),
    source      VARCHAR(64) NOT NULL DEFAULT 'osm',     -- osm | tianditu | manual
    source_id   VARCHAR(128),
    lon         DOUBLE PRECISION,
    lat         DOUBLE PRECISION,
    osm_type    VARCHAR(16),
    osm_id      BIGINT,
    tags        JSONB DEFAULT '{}',
    geom        geometry(Point, 4326) NOT NULL,
    created_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

COMMENT ON TABLE poi IS 'POI 兴趣点表';
COMMENT ON COLUMN poi.source IS '数据来源: osm | tianditu | manual';
COMMENT ON COLUMN poi.tags IS 'OSM 原始标签 JSON';

-- ============================================================
-- Spatial Analysis Log (空间分析日志，用于 Turf vs PostGIS 对比)
-- ============================================================
CREATE TABLE IF NOT EXISTS analysis_log (
    id              SERIAL PRIMARY KEY,
    analysis_type   VARCHAR(32) NOT NULL,               -- buffer | within_polygon | within_circle
    center_geom     geometry(Point, 4326),
    radius_m        DOUBLE PRECISION,
    polygon_geom    geometry(Polygon, 4326),
    turf_count      INTEGER,
    turf_time_ms    DOUBLE PRECISION,
    postgis_count   INTEGER,
    postgis_time_ms DOUBLE PRECISION,
    request_params  JSONB DEFAULT '{}',
    created_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

COMMENT ON TABLE analysis_log IS '空间分析对比日志';

COMMIT;
