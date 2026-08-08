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
public class DistrictGeoJSON {

    private String type;
    private Map<String, Object> properties;
    private Object geometry;

    public static final String FEATURE_TYPE = "Feature";

    public static DistrictGeoJSON of(Map<String, Object> properties, String geometryJson) {
        // geometry will be parsed from the JSON string by the service layer
        return DistrictGeoJSON.builder()
                .type(FEATURE_TYPE)
                .properties(properties)
                .geometry(geometryJson)
                .build();
    }
}
