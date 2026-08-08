-- ============================================================
-- Wuhan GeoHub — Data Import Pipeline
-- OSM武汉POI数据 下载、清洗、导入脚本
-- ============================================================

-- STEP 1: Download Hubei POI data from Geofabrik
-- Manual step: download from https://download.geofabrik.de/asia/china.html
-- File: hubei-latest.osm.pbf

-- STEP 2: Extract POIs using osmium or osmfilter
-- osmium tags-filter hubei-latest.osm.pbf
--   "amenity=school,university,college,kindergarten,hospital,clinic,pharmacy,marketplace"
--   "shop=supermarket,convenience,mall,department_store"
--   "railway=station,subway_entrance,tram_stop"
--   "tourism=attraction,museum,gallery"
--   "leisure=park,garden"
--   -o wuhan-pois-filtered.osm.pbf

-- STEP 3: Convert to GeoJSON for import
-- ogr2ogr -f GeoJSON wuhan_pois.geojson wuhan-pois-filtered.osm.pbf points

-- STEP 4: Clip to Wuhan boundary
-- ogr2ogr -f GeoJSON -clipsrc wuhan_boundary.geojson wuhan_pois_clipped.geojson wuhan_pois.geojson

-- STEP 5: Import to PostgreSQL
-- ogr2ogr -f PostgreSQL PG:"dbname=wuhan_geohub user=geohub host=localhost" \
--   wuhan_pois_clipped.geojson -nln poi_raw

-- STEP 6: Classify and insert into poi table
-- Run the classification SQL below

-- ============================================================
-- OSM Tag → Category Mapping
-- ============================================================

-- Education: amenity IN ('school','university','college','kindergarten','library')
-- Healthcare: amenity IN ('hospital','clinic','pharmacy','doctors','dentist')
-- Commercial: shop IN ('supermarket','convenience','mall','department_store')
--             OR amenity IN ('marketplace','bank','atm','post_office')
-- Transport: railway IN ('station','subway_entrance','tram_stop')
--            OR amenity IN ('bus_station','ferry_terminal')
-- Tourism: tourism IN ('attraction','museum','gallery','zoo','theme_park')
--          OR leisure IN ('park','garden','nature_reserve')
--          OR historic IN ('monument','castle','ruins','memorial')

-- ============================================================
-- Classification INSERT (run after loading poi_raw)
-- ============================================================
INSERT INTO poi (name, category_id, address, district_id, source, source_id, tags, geom)
SELECT
    COALESCE(
        raw.tags->>'name:zh',
        raw.tags->>'name',
        raw.tags->>'brand',
        raw.tags->>'official_name',
        '未命名'
    ) AS name,
    CASE
        WHEN raw.tags->>'amenity' IN ('school','university','college','kindergarten','library')
            THEN (SELECT id FROM poi_category WHERE code='education')
        WHEN raw.tags->>'amenity' IN ('hospital','clinic','pharmacy','doctors','dentist')
            THEN (SELECT id FROM poi_category WHERE code='healthcare')
        WHEN raw.tags->>'shop' IN ('supermarket','convenience','mall','department_store')
              OR raw.tags->>'amenity' IN ('marketplace','bank','atm','post_office')
            THEN (SELECT id FROM poi_category WHERE code='commercial')
        WHEN raw.tags->>'railway' IN ('station','subway_entrance','tram_stop')
              OR raw.tags->>'amenity' IN ('bus_station','ferry_terminal')
            THEN (SELECT id FROM poi_category WHERE code='transport')
        WHEN raw.tags->>'tourism' IN ('attraction','museum','gallery','zoo','theme_park')
              OR raw.tags->>'leisure' IN ('park','garden','nature_reserve')
              OR raw.tags->>'historic' IN ('monument','castle','ruins','memorial')
            THEN (SELECT id FROM poi_category WHERE code='tourism')
        ELSE NULL
    END AS category_id,
    COALESCE(
        raw.tags->>'addr:full',
        CONCAT_WS('',
            CASE WHEN raw.tags->>'addr:street' IS NOT NULL
                THEN raw.tags->>'addr:street' END,
            CASE WHEN raw.tags->>'addr:housenumber' IS NOT NULL
                THEN raw.tags->>'addr:housenumber' END
        ),
        '未知地址'
    ) AS address,
    (
        SELECT d.id FROM district d
        WHERE ST_Contains(d.geom, raw.wkb_geometry)
        ORDER BY d.level DESC
        LIMIT 1
    ) AS district_id,
    'osm' AS source,
    raw.tags->>'osm_id' AS source_id,
    raw.tags AS tags,
    raw.wkb_geometry AS geom
FROM poi_raw raw
WHERE
    CASE
        WHEN raw.tags->>'amenity' IN ('school','university','college','kindergarten','library') THEN true
        WHEN raw.tags->>'amenity' IN ('hospital','clinic','pharmacy','doctors','dentist') THEN true
        WHEN raw.tags->>'shop' IN ('supermarket','convenience','mall','department_store')
              OR raw.tags->>'amenity' IN ('marketplace','bank','atm','post_office') THEN true
        WHEN raw.tags->>'railway' IN ('station','subway_entrance','tram_stop')
              OR raw.tags->>'amenity' IN ('bus_station','ferry_terminal') THEN true
        WHEN raw.tags->>'tourism' IN ('attraction','museum','gallery','zoo','theme_park')
              OR raw.tags->>'leisure' IN ('park','garden','nature_reserve')
              OR raw.tags->>'historic' IN ('monument','castle','ruins','memorial') THEN true
        ELSE false
    END;
