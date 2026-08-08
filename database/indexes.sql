-- ============================================================
-- Wuhan GeoHub — Indexes
-- ============================================================

BEGIN;

-- Spatial indexes
CREATE INDEX IF NOT EXISTS idx_poi_geom ON poi USING GIST (geom);
CREATE INDEX IF NOT EXISTS idx_district_geom ON district USING GIST (geom);

-- Foreign key and filter indexes
CREATE INDEX IF NOT EXISTS idx_poi_category_id ON poi (category_id);
CREATE INDEX IF NOT EXISTS idx_poi_district_id ON poi (district_id);
CREATE INDEX IF NOT EXISTS idx_poi_source ON poi (source);
CREATE INDEX IF NOT EXISTS idx_poi_name ON poi USING BTREE (name);

-- Composite index for common queries
CREATE INDEX IF NOT EXISTS idx_poi_cat_dist ON poi (category_id, district_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_poi_osm_unique
    ON poi (osm_type, osm_id)
    WHERE osm_type IS NOT NULL AND osm_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_poi_dedup
    ON poi (name, category_id, ST_X(geom), ST_Y(geom));

-- Index on analysis log
CREATE INDEX IF NOT EXISTS idx_analysis_type ON analysis_log (analysis_type);
CREATE INDEX IF NOT EXISTS idx_analysis_log_geom ON analysis_log USING GIST (center_geom);

-- Category indexes
CREATE INDEX IF NOT EXISTS idx_poi_category_code ON poi_category (code);

COMMIT;
