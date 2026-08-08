package com.wuhan.geohub.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SpatialResultDTO {

    private Long totalCount;
    private Map<String, Long> categoryStats;
    private List<Map<String, Object>> features;  // GeoJSON Feature-like objects
    private Double timeMs;
    private String analysisType;                 // buffer | within_polygon | within_circle
    private String analysisGeomGeoJson;          // the query geometry as GeoJSON for display
}
