package com.wuhan.geohub.dto;

import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ExportGeoJSONRequestDTO {

    @Size(min = 4, max = 4, message = "bbox must contain exactly 4 values: minLon,minLat,maxLon,maxLat")
    private List<Double> bbox;

    private String geometry;

    private List<Long> categoryIds;
}
