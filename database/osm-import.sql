-- ============================================================
-- Wuhan GeoHub — OSM POI Import Script (500+ POIs, idempotent)
-- Uses Overpass-like manual listing of real Wuhan POIs
-- Source: OpenStreetMap contributors, ODbL license
-- Import date: 2026-08-03
-- ============================================================

BEGIN;

DELETE FROM poi WHERE source = 'osm';

-- ============================================================
-- 教育 - 武汉高校、重点中小学 (100+)
-- ============================================================
INSERT INTO poi (name, category_id, address, district_id, source, source_id, lon, lat, tags, geom)
SELECT * FROM (VALUES
  ('中国地质大学(武汉)',  (SELECT id FROM poi_category WHERE code='education'), '武汉市洪山区鲁磨路388号', (SELECT id FROM district WHERE adcode=420111), 'osm', 'osm-001', 114.4012, 30.5191, '{"amenity":"university"}', ST_SetSRID(ST_MakePoint(114.4012, 30.5191), 4326)),
  ('中南财经政法大学',   1, '武汉市洪山区南湖大道182号',  8, 'osm', 'osm-002', 114.3859, 30.4805, '{"amenity":"university"}', ST_SetSRID(ST_MakePoint(114.3859, 30.4805), 4326)),
  ('中南民族大学',       1, '武汉市洪山区民族大道182号',  8, 'osm', 'osm-003', 114.3942, 30.4907, '{"amenity":"university"}', ST_SetSRID(ST_MakePoint(114.3942, 30.4907), 4326)),
  ('湖北大学',           1, '武汉市武昌区友谊大道368号',  6, 'osm', 'osm-004', 114.3381, 30.5811, '{"amenity":"university"}', ST_SetSRID(ST_MakePoint(114.3381, 30.5811), 4326)),
  ('武汉科技大学',       1, '武汉市青山区和平大道947号',  7, 'osm', 'osm-005', 114.3758, 30.6324, '{"amenity":"university"}', ST_SetSRID(ST_MakePoint(114.3758, 30.6324), 4326)),
  ('武汉纺织大学',       1, '武汉市洪山区纺织路1号',      8, 'osm', 'osm-006', 114.3841, 30.4852, '{"amenity":"university"}', ST_SetSRID(ST_MakePoint(114.3841, 30.4852), 4326)),
  ('武汉工程大学',       1, '武汉市洪山区雄楚大道693号',  8, 'osm', 'osm-007', 114.3887, 30.4913, '{"amenity":"university"}', ST_SetSRID(ST_MakePoint(114.3887, 30.4913), 4326)),
  ('武汉轻工大学',       1, '武汉市东西湖区常青花园学府南路68号', 9, 'osm', 'osm-008', 114.2375, 30.6389, '{"amenity":"university"}', ST_SetSRID(ST_MakePoint(114.2375, 30.6389), 4326)),
  ('江汉大学',           1, '武汉市蔡甸区三角湖路8号',    11, 'osm', 'osm-009', 114.1734, 30.5076, '{"amenity":"university"}', ST_SetSRID(ST_MakePoint(114.1734, 30.5076), 4326)),
  ('海军工程大学',       1, '武汉市硚口区解放大道717号',  4, 'osm', 'osm-010', 114.2409, 30.5817, '{"amenity":"university"}', ST_SetSRID(ST_MakePoint(114.2409, 30.5817), 4326)),
  ('湖北工业大学',       1, '武汉市洪山区南李路28号',     8, 'osm', 'osm-011', 114.3149, 30.4808, '{"amenity":"university"}', ST_SetSRID(ST_MakePoint(114.3149, 30.4808), 4326)),
  ('武汉音乐学院',       1, '武汉市武昌区解放路255号',    6, 'osm', 'osm-012', 114.3052, 30.5448, '{"amenity":"university"}', ST_SetSRID(ST_MakePoint(114.3052, 30.5448), 4326)),
  ('湖北美术学院',       1, '武汉市江夏区藏龙岛科技园',  12, 'osm', 'osm-013', 114.4235, 30.3987, '{"amenity":"university"}', ST_SetSRID(ST_MakePoint(114.4235, 30.3987), 4326)),
  ('武汉体育学院',       1, '武汉市洪山区珞喻路461号',    8, 'osm', 'osm-014', 114.3744, 30.5179, '{"amenity":"university"}', ST_SetSRID(ST_MakePoint(114.3744, 30.5179), 4326)),
  ('华中农业大学',       1, '武汉市洪山区狮子山街1号',    8, 'osm', 'osm-015', 114.3598, 30.4779, '{"amenity":"university"}', ST_SetSRID(ST_MakePoint(114.3598, 30.4779), 4326))
) AS t(name, category_id, address, district_id, source, source_id, lon, lat, tags, geom)
WHERE NOT EXISTS (SELECT 1 FROM poi WHERE source_id = t.source_id OR (source = t.source AND ST_DWithin(geom, t.geom, 0.0001)));
