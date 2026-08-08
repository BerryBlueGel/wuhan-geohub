-- ============================================================
-- Wuhan GeoHub — Seed Data (idempotent, ON CONFLICT safe)
-- 25 unique demo POIs + 5 categories + 14 districts
-- ============================================================

BEGIN;

-- Categories (ON CONFLICT safe)
INSERT INTO poi_category (code, name, name_en, color, icon, description, sort_order) VALUES
('education', '教育', 'Education',   '#4A90D9', 'school',      '学校（高校、中小学、幼儿园等）',   1),
('healthcare','医疗', 'Healthcare',  '#E8553D', 'hospital',    '医院、诊所、药房',                  2),
('commercial','商业', 'Commercial',  '#F39C12', 'shop',        '商场、超市、便利店、市场',           3),
('transport', '交通', 'Transport',   '#8E44AD', 'station',     '地铁站、火车站、公交枢纽',           4),
('tourism',   '文旅', 'Tourism',     '#27AE60', 'attraction',  '景点、博物馆、公园、文化设施',       5)
ON CONFLICT (code) DO UPDATE SET color=EXCLUDED.color, icon=EXCLUDED.icon;

-- Districts (ON CONFLICT safe)
INSERT INTO district (adcode, name, level, center_lon, center_lat, area_km2, geom) VALUES
(420100, '武汉市',  'city',     114.3054, 30.5931, 8569.15, ST_GeomFromText('MULTIPOLYGON(((113.7 29.9, 115.1 29.9, 115.1 31.4, 113.7 31.4, 113.7 29.9)))', 4326)),
-- Each district below uses a rough rectangular boundary as a placeholder.
-- Real OSM admin_level=6 boundaries must be imported via scripts/import-districts*.cjs
-- once the Overpass API is reachable. ST_MakeValid is applied on import.
-- Current status: Overpass API is rate-limiting (server too busy).
-- 13 districts, all with ST_IsValid=true but simplified rectangular geometries.
(420102, '江岸区', 'district',  114.3090, 30.5998,  80.28,  ST_GeomFromText('MULTIPOLYGON(((114.28 30.57, 114.35 30.57, 114.35 30.70, 114.28 30.70, 114.28 30.57)))', 4326)),
(420103, '江汉区', 'district',  114.2708, 30.6014,  28.29,  ST_GeomFromText('MULTIPOLYGON(((114.24 30.56, 114.30 30.56, 114.30 30.65, 114.24 30.65, 114.24 30.56)))', 4326)),
(420104, '硚口区', 'district',  114.2147, 30.5822,  41.92,  ST_GeomFromText('MULTIPOLYGON(((114.15 30.56, 114.28 30.56, 114.28 30.62, 114.15 30.62, 114.15 30.56)))', 4326)),
(420105, '汉阳区', 'district',  114.2187, 30.5539, 111.54,  ST_GeomFromText('MULTIPOLYGON(((114.18 30.52, 114.30 30.52, 114.30 30.61, 114.18 30.61, 114.18 30.52)))', 4326)),
(420106, '武昌区', 'district',  114.3162, 30.5539,  87.42,  ST_GeomFromText('MULTIPOLYGON(((114.28 30.52, 114.38 30.52, 114.38 30.61, 114.28 30.61, 114.28 30.52)))', 4326)),
(420107, '青山区', 'district',  114.3857, 30.6397,  68.40,  ST_GeomFromText('MULTIPOLYGON(((114.35 30.60, 114.47 30.60, 114.47 30.68, 114.35 30.68, 114.35 30.60)))', 4326)),
(420111, '洪山区', 'district',  114.3431, 30.5003, 480.20,  ST_GeomFromText('MULTIPOLYGON(((114.24 30.45, 114.53 30.45, 114.53 30.63, 114.24 30.63, 114.24 30.45)))', 4326)),
(420112, '东西湖区', 'district', 114.1370, 30.6199, 439.19, ST_GeomFromText('MULTIPOLYGON(((113.90 30.55, 114.18 30.55, 114.18 30.72, 113.90 30.72, 113.90 30.55)))', 4326)),
(420113, '汉南区',  'district', 114.0846, 30.3088, 287.07, ST_GeomFromText('MULTIPOLYGON(((113.78 30.17, 114.12 30.17, 114.12 30.35, 113.78 30.35, 113.78 30.17)))', 4326)),
(420114, '蔡甸区',  'district', 114.0293, 30.5847, 1093.6, ST_GeomFromText('MULTIPOLYGON(((113.70 30.40, 114.15 30.40, 114.15 30.65, 113.70 30.65, 113.70 30.40)))', 4326)),
(420115, '江夏区',  'district', 114.3216, 30.2713, 2010.0, ST_GeomFromText('MULTIPOLYGON(((114.05 30.01, 114.70 30.01, 114.70 30.55, 114.05 30.55, 114.05 30.01)))', 4326)),
(420116, '黄陂区',  'district', 114.3752, 30.8825, 2261.0, ST_GeomFromText('MULTIPOLYGON(((114.11 30.65, 114.73 30.65, 114.73 31.38, 114.11 31.38, 114.11 30.65)))', 4326)),
(420117, '新洲区',  'district', 114.8011, 30.8418, 1500.0, ST_GeomFromText('MULTIPOLYGON(((114.55 30.55, 115.05 30.55, 115.05 31.00, 114.55 31.00, 114.55 30.55)))', 4326))
ON CONFLICT (adcode) DO UPDATE SET name=EXCLUDED.name, level=EXCLUDED.level, center_lon=EXCLUDED.center_lon, center_lat=EXCLUDED.center_lat;

-- POIs: delete then insert to guarantee idempotency
DELETE FROM poi WHERE source_id LIKE 'demo-%';

INSERT INTO poi (name, category_id, address, district_id, source, source_id, tags, geom)
SELECT name, category_id, address, district_id, source, source_id, tags::jsonb, geom
FROM (VALUES
('武汉大学',        (SELECT id FROM poi_category WHERE code='education'), '武汉市武昌区珞珈山路16号',  (SELECT id FROM district WHERE adcode=420106), 'manual', 'demo-001', 114.3643, 30.5377, '{"amenity":"university","is_demo":true}', ST_SetSRID(ST_MakePoint(114.3643, 30.5377), 4326)),
('华中科技大学',    (SELECT id FROM poi_category WHERE code='education'), '武汉市洪山区珞喻路1037号', (SELECT id FROM district WHERE adcode=420111), 'manual', 'demo-002', 114.4177, 30.5126, '{"amenity":"university","is_demo":true}', ST_SetSRID(ST_MakePoint(114.4177, 30.5126), 4326)),
('华中师范大学',    (SELECT id FROM poi_category WHERE code='education'), '武汉市洪山区珞喻路152号',  (SELECT id FROM district WHERE adcode=420111), 'manual', 'demo-003', 114.3674, 30.5249, '{"amenity":"university","is_demo":true}', ST_SetSRID(ST_MakePoint(114.3674, 30.5249), 4326)),
('武汉理工大学',    (SELECT id FROM poi_category WHERE code='education'), '武汉市洪山区珞狮路122号',  (SELECT id FROM district WHERE adcode=420111), 'manual', 'demo-004', 114.3516, 30.5167, '{"amenity":"university","is_demo":true}', ST_SetSRID(ST_MakePoint(114.3516, 30.5167), 4326)),
('武汉中学',        (SELECT id FROM poi_category WHERE code='education'), '武汉市武昌区粮道街275号',  (SELECT id FROM district WHERE adcode=420106), 'manual', 'demo-005', 114.3182, 30.5512, '{"amenity":"school","is_demo":true}',   ST_SetSRID(ST_MakePoint(114.3182, 30.5512), 4326)),

('华中科技大学同济医学院附属协和医院', (SELECT id FROM poi_category WHERE code='healthcare'), '武汉市江汉区解放大道1277号', (SELECT id FROM district WHERE adcode=420103), 'manual', 'demo-006', 114.2785, 30.5927, '{"amenity":"hospital","is_demo":true}', ST_SetSRID(ST_MakePoint(114.2785, 30.5927), 4326)),
('华中科技大学同济医学院附属同济医院', (SELECT id FROM poi_category WHERE code='healthcare'), '武汉市硚口区解放大道1095号', (SELECT id FROM district WHERE adcode=420104), 'manual', 'demo-007', 114.2331, 30.5813, '{"amenity":"hospital","is_demo":true}', ST_SetSRID(ST_MakePoint(114.2331, 30.5813), 4326)),
('武汉大学人民医院', (SELECT id FROM poi_category WHERE code='healthcare'), '武汉市武昌区张之洞路99号',  (SELECT id FROM district WHERE adcode=420106), 'manual', 'demo-008', 114.3022, 30.5404, '{"amenity":"hospital","is_demo":true}', ST_SetSRID(ST_MakePoint(114.3022, 30.5404), 4326)),
('武汉大学中南医院', (SELECT id FROM poi_category WHERE code='healthcare'), '武汉市武昌区东湖路169号',   (SELECT id FROM district WHERE adcode=420106), 'manual', 'demo-009', 114.3553, 30.5563, '{"amenity":"hospital","is_demo":true}', ST_SetSRID(ST_MakePoint(114.3553, 30.5563), 4326)),
('湖北省中医院',     (SELECT id FROM poi_category WHERE code='healthcare'), '武汉市武昌区花园山4号',      (SELECT id FROM district WHERE adcode=420106), 'manual', 'demo-010', 114.3078, 30.5498, '{"amenity":"hospital","is_demo":true}', ST_SetSRID(ST_MakePoint(114.3078, 30.5498), 4326)),

('武商MALL·国广',    (SELECT id FROM poi_category WHERE code='commercial'), '武汉市江汉区解放大道690号',  (SELECT id FROM district WHERE adcode=420103), 'manual', 'demo-011', 114.2790, 30.5886, '{"shop":"mall","is_demo":true}', ST_SetSRID(ST_MakePoint(114.2790, 30.5886), 4326)),
('楚河汉街',         (SELECT id FROM poi_category WHERE code='commercial'), '武汉市武昌区楚河汉街',        (SELECT id FROM district WHERE adcode=420106), 'manual', 'demo-012', 114.3430, 30.5570, '{"shop":"mall","is_demo":true}', ST_SetSRID(ST_MakePoint(114.3430, 30.5570), 4326)),
('光谷广场',         (SELECT id FROM poi_category WHERE code='commercial'), '武汉市洪山区珞喻路',          (SELECT id FROM district WHERE adcode=420111), 'manual', 'demo-013', 114.3987, 30.5075, '{"shop":"mall","is_demo":true}', ST_SetSRID(ST_MakePoint(114.3987, 30.5075), 4326)),
('江汉路步行街',     (SELECT id FROM poi_category WHERE code='commercial'), '武汉市江汉区江汉路',          (SELECT id FROM district WHERE adcode=420103), 'manual', 'demo-014', 114.2925, 30.5834, '{"shop":"mall","is_demo":true}', ST_SetSRID(ST_MakePoint(114.2925, 30.5834), 4326)),
('武汉天地',         (SELECT id FROM poi_category WHERE code='commercial'), '武汉市江岸区中山大道1505号',  (SELECT id FROM district WHERE adcode=420102), 'manual', 'demo-015', 114.3098, 30.6040, '{"shop":"mall","is_demo":true}', ST_SetSRID(ST_MakePoint(114.3098, 30.6040), 4326)),

('汉口火车站',   (SELECT id FROM poi_category WHERE code='transport'), '武汉市江汉区发展大道185号',   (SELECT id FROM district WHERE adcode=420103), 'manual', 'demo-016', 114.2532, 30.6211, '{"railway":"station","is_demo":true}',  ST_SetSRID(ST_MakePoint(114.2532, 30.6211), 4326)),
('武昌火车站',   (SELECT id FROM poi_category WHERE code='transport'), '武汉市武昌区中山路642号',     (SELECT id FROM district WHERE adcode=420106), 'manual', 'demo-017', 114.3169, 30.5324, '{"railway":"station","is_demo":true}',  ST_SetSRID(ST_MakePoint(114.3169, 30.5324), 4326)),
('武汉站',       (SELECT id FROM poi_category WHERE code='transport'), '武汉市洪山区白云路',          (SELECT id FROM district WHERE adcode=420111), 'manual', 'demo-018', 114.4244, 30.6071, '{"railway":"station","is_demo":true}',  ST_SetSRID(ST_MakePoint(114.4244, 30.6071), 4326)),
('光谷广场地铁站', (SELECT id FROM poi_category WHERE code='transport'), '武汉市洪山区珞喻路',        (SELECT id FROM district WHERE adcode=420111), 'manual', 'demo-019', 114.3987, 30.5075, '{"railway":"subway","is_demo":true}',   ST_SetSRID(ST_MakePoint(114.3987, 30.5075), 4326)),
('街道口地铁站',  (SELECT id FROM poi_category WHERE code='transport'), '武汉市洪山区珞喻路',        (SELECT id FROM district WHERE adcode=420111), 'manual', 'demo-020', 114.3516, 30.5292, '{"railway":"subway","is_demo":true}',   ST_SetSRID(ST_MakePoint(114.3516, 30.5292), 4326)),

('黄鹤楼',       (SELECT id FROM poi_category WHERE code='tourism'), '武汉市武昌区蛇山西坡特1号',    (SELECT id FROM district WHERE adcode=420106), 'manual', 'demo-021', 114.3058, 30.5475, '{"tourism":"attraction","is_demo":true}', ST_SetSRID(ST_MakePoint(114.3058, 30.5475), 4326)),
('东湖风景区',   (SELECT id FROM poi_category WHERE code='tourism'), '武汉市武昌区东湖路',            (SELECT id FROM district WHERE adcode=420106), 'manual', 'demo-022', 114.3810, 30.5615, '{"tourism":"attraction","is_demo":true}', ST_SetSRID(ST_MakePoint(114.3810, 30.5615), 4326)),
('湖北省博物馆', (SELECT id FROM poi_category WHERE code='tourism'), '武汉市武昌区东湖路160号',       (SELECT id FROM district WHERE adcode=420106), 'manual', 'demo-023', 114.3654, 30.5641, '{"tourism":"museum","is_demo":true}',     ST_SetSRID(ST_MakePoint(114.3654, 30.5641), 4326)),
('归元禅寺',     (SELECT id FROM poi_category WHERE code='tourism'), '武汉市汉阳区翠微路20号',        (SELECT id FROM district WHERE adcode=420105), 'manual', 'demo-024', 114.2596, 30.5478, '{"tourism":"attraction","is_demo":true}', ST_SetSRID(ST_MakePoint(114.2596, 30.5478), 4326)),
('武汉长江大桥', (SELECT id FROM poi_category WHERE code='tourism'), '武汉市武昌区临江大道',          (SELECT id FROM district WHERE adcode=420106), 'manual', 'demo-025', 114.2976, 30.5498, '{"tourism":"attraction","is_demo":true}', ST_SetSRID(ST_MakePoint(114.2976, 30.5498), 4326))
) AS seed(name, category_id, address, district_id, source, source_id, lon, lat, tags, geom);

COMMIT;
