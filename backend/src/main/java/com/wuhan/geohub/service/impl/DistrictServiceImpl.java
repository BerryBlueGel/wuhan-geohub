package com.wuhan.geohub.service.impl;

import com.wuhan.geohub.dto.DistrictDTO;
import com.wuhan.geohub.entity.District;
import com.wuhan.geohub.mapper.DistrictMapper;
import com.wuhan.geohub.service.DistrictService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class DistrictServiceImpl implements DistrictService {

    private final DistrictMapper districtMapper;

    @Override
    public List<DistrictDTO> getAllDistricts() {
        return districtMapper.selectList(null).stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    @Override
    public DistrictDTO getDistrictById(Long id) {
        District district = districtMapper.selectById(id);
        if (district == null) {
            return null;
        }
        return toDTO(district);
    }

    @Override
    public Map<String, Object> getDistrictGeoJson(Long id) {
        Map<String, Object> row = districtMapper.selectWithGeoJson(id);
        if (row == null) return null;
        return buildGeoJsonFeature(row);
    }

    @Override
    public Map<String, Object> getAllDistrictsGeoJson() {
        List<Map<String, Object>> rows = districtMapper.selectAllWithGeoJson();
        List<Map<String, Object>> features = rows.stream()
                .map(this::buildGeoJsonFeature)
                .collect(Collectors.toList());

        Map<String, Object> featureCollection = new LinkedHashMap<>();
        featureCollection.put("type", "FeatureCollection");
        featureCollection.put("features", features);
        return featureCollection;
    }

    @Override
    public DistrictDTO getDistrictByPoint(Double lon, Double lat) {
        District district = districtMapper.findByPoint(lon, lat);
        if (district == null) return null;
        return toDTO(district);
    }

    private DistrictDTO toDTO(District district) {
        return DistrictDTO.builder()
                .id(district.getId())
                .adcode(district.getAdcode())
                .name(district.getName())
                .level(district.getLevel())
                .centerLon(district.getCenterLon())
                .centerLat(district.getCenterLat())
                .areaKm2(district.getAreaKm2())
                .referenceAreaKm2(district.getReferenceAreaKm2())
                .dataSource(district.getDataSource())
                .boundaryScope(district.getBoundaryScope())
                .sourceDate(district.getSourceDate())
                .osmRelationId(district.getOsmRelationId())
                .build();
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> buildGeoJsonFeature(Map<String, Object> row) {
        Map<String, Object> feature = new LinkedHashMap<>();
        feature.put("type", "Feature");

        Map<String, Object> properties = new LinkedHashMap<>();
        properties.put("adcode", row.get("adcode"));
        properties.put("name", row.get("name"));
        properties.put("level", row.get("level"));

        // Metadata fields — MyBatis HashMap resultMap uses property names as keys
        // selectAllWithGeoJson includes these columns; selectWithGeoJson (single) does not
        properties.put("area_km2", row.get("area_km2"));
        properties.put("reference_area_km2", row.get("reference_area_km2"));
        properties.put("data_source", row.get("data_source"));
        properties.put("boundary_scope", row.get("boundary_scope"));
        properties.put("source_date", row.get("source_date"));
        properties.put("osm_relation_id", row.get("osm_relation_id"));

        feature.put("properties", properties);

        // geom_json is mapped as a property in the resultMap
        String geomJson = (String) row.get("geom_json");
        if (geomJson != null) {
            try {
                feature.put("geometry", new com.fasterxml.jackson.databind.ObjectMapper().readValue(geomJson, Map.class));
            } catch (Exception e) {
                log.error("Failed to parse geometry JSON for district adcode={}", row.get("adcode"), e);
            }
        } else {
            log.warn("geom_json not found for district adcode={}", row.get("adcode"));
        }

        return feature;
    }
}
