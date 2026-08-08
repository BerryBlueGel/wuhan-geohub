package com.wuhan.geohub.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PoiGeoJSON {

    private String type;
    private Map<String, Object> properties;
    private Object geometry;

    public static final String FEATURE_TYPE = "Feature";

    public static PoiGeoJSON of(Map<String, Object> properties, String geometryJson) {
        return PoiGeoJSON.builder()
                .type(FEATURE_TYPE)
                .properties(properties)
                .geometry(geometryJson)
                .build();
    }
}
