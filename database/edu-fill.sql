BEGIN;

INSERT INTO poi (name, category_id, address, district_id, source, source_id, lon, lat, tags, geom)
SELECT * FROM (VALUES
  ('武汉市第二中学',      1, '武汉市江岸区中山大道1465号',   (SELECT id FROM district WHERE adcode=420102), 'manual', 'edu-050', 114.3044, 30.6018, '{"amenity":"school"}'::jsonb, ST_SetSRID(ST_MakePoint(114.3044, 30.6018), 4326)),
  ('武汉市第六中学',      1, '武汉市江岸区球场路64号',      (SELECT id FROM district WHERE adcode=420102), 'manual', 'edu-051', 114.2969, 30.6087, '{"amenity":"school"}'::jsonb, ST_SetSRID(ST_MakePoint(114.2969, 30.6087), 4326)),
  ('武汉市育才小学',      1, '武汉市江岸区黄孝河路',        (SELECT id FROM district WHERE adcode=420102), 'manual', 'edu-052', 114.2990, 30.6220, '{"amenity":"school"}'::jsonb, ST_SetSRID(ST_MakePoint(114.2990, 30.6220), 4326)),
  ('武汉市第一中学',      1, '武汉市江汉区民主一街7号',     (SELECT id FROM district WHERE adcode=420103), 'manual', 'edu-053', 114.2823, 30.5894, '{"amenity":"school"}'::jsonb, ST_SetSRID(ST_MakePoint(114.2823, 30.5894), 4326)),
  ('武汉市红领巾学校',    1, '武汉市江汉区前进一路',        (SELECT id FROM district WHERE adcode=420103), 'manual', 'edu-054', 114.2831, 30.5865, '{"amenity":"school"}'::jsonb, ST_SetSRID(ST_MakePoint(114.2831, 30.5865), 4326)),
  ('武汉市第十一中学',    1, '武汉市硚口区崇仁路211号',     (SELECT id FROM district WHERE adcode=420104), 'manual', 'edu-055', 114.2703, 30.5747, '{"amenity":"school"}'::jsonb, ST_SetSRID(ST_MakePoint(114.2703, 30.5747), 4326)),
  ('武汉市第三中学',      1, '武汉市汉阳区拦江路142号',     (SELECT id FROM district WHERE adcode=420105), 'manual', 'edu-056', 114.2800, 30.5392, '{"amenity":"school"}'::jsonb, ST_SetSRID(ST_MakePoint(114.2800, 30.5392), 4326)),
  ('湖北省武昌实验中学',  1, '武汉市武昌区火炬路48号',      (SELECT id FROM district WHERE adcode=420106), 'manual', 'edu-057', 114.3082, 30.5538, '{"amenity":"school"}'::jsonb, ST_SetSRID(ST_MakePoint(114.3082, 30.5538), 4326)),
  ('武汉小学',            1, '武汉市武昌区中南路5号',        (SELECT id FROM district WHERE adcode=420106), 'manual', 'edu-058', 114.3360, 30.5425, '{"amenity":"school"}'::jsonb, ST_SetSRID(ST_MakePoint(114.3360, 30.5425), 4326)),
  ('湖北省图书馆',        1, '武汉市武昌区公正路25号',       (SELECT id FROM district WHERE adcode=420106), 'manual', 'edu-059', 114.3420, 30.5636, '{"amenity":"library"}'::jsonb, ST_SetSRID(ST_MakePoint(114.3420, 30.5636), 4326)),
  ('武汉市武钢三中',      1, '武汉市青山区红钢二街1号',     (SELECT id FROM district WHERE adcode=420107), 'manual', 'edu-060', 114.3916, 30.6368, '{"amenity":"school"}'::jsonb, ST_SetSRID(ST_MakePoint(114.3916, 30.6368), 4326)),
  ('武汉市洪山高级中学',  1, '武汉市洪山区雄楚大道856号',   (SELECT id FROM district WHERE adcode=420111), 'manual', 'edu-061', 114.3651, 30.4921, '{"amenity":"school"}'::jsonb, ST_SetSRID(ST_MakePoint(114.3651, 30.4921), 4326)),
  ('武汉市东西湖中学',    1, '武汉市东西湖区吴家山街',      (SELECT id FROM district WHERE adcode=420112), 'manual', 'edu-062', 114.1381, 30.6204, '{"amenity":"school"}'::jsonb, ST_SetSRID(ST_MakePoint(114.1381, 30.6204), 4326)),
  ('武汉市汉南一中',      1, '武汉市汉南区纱帽街',          (SELECT id FROM district WHERE adcode=420113), 'manual', 'edu-063', 114.0842, 30.3091, '{"amenity":"school"}'::jsonb, ST_SetSRID(ST_MakePoint(114.0842, 30.3091), 4326)),
  ('武汉市蔡甸区第一中学', 1, '武汉市蔡甸区蔡甸街巴梅巷20号',(SELECT id FROM district WHERE adcode=420114), 'manual', 'edu-064', 114.0308, 30.5865, '{"amenity":"school"}'::jsonb, ST_SetSRID(ST_MakePoint(114.0308, 30.5865), 4326)),
  ('武汉市江夏区第一中学', 1, '武汉市江夏区纸坊街兴新街101号',(SELECT id FROM district WHERE adcode=420115), 'manual', 'edu-065', 114.3227, 30.3499, '{"amenity":"school"}'::jsonb, ST_SetSRID(ST_MakePoint(114.3227, 30.3499), 4326)),
  ('武汉市黄陂区第一中学', 1, '武汉市黄陂区前川街木兰大道',  (SELECT id FROM district WHERE adcode=420116), 'manual', 'edu-066', 114.3755, 30.8836, '{"amenity":"school"}'::jsonb, ST_SetSRID(ST_MakePoint(114.3755, 30.8836), 4326)),
  ('武汉市新洲区第一中学', 1, '武汉市新洲区邾城街邾城大道',  (SELECT id FROM district WHERE adcode=420117), 'manual', 'edu-067', 114.8018, 30.8419, '{"amenity":"school"}'::jsonb, ST_SetSRID(ST_MakePoint(114.8018, 30.8419), 4326))
) AS t(name, category_id, address, district_id, source, source_id, lon, lat, tags, geom)
WHERE NOT EXISTS (SELECT 1 FROM poi WHERE source_id = t.source_id)
AND NOT EXISTS (SELECT 1 FROM poi WHERE name = t.name AND category_id = t.category_id AND ST_X(geom)::numeric(10,6) = t.lon::numeric(10,6));

COMMIT;
