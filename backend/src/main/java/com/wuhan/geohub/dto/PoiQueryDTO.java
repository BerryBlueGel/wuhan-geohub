package com.wuhan.geohub.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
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
public class PoiQueryDTO {

    @Size(min = 4, max = 4, message = "bbox must contain exactly 4 values: minLon,minLat,maxLon,maxLat")
    private List<Double> bbox;

    private List<Long> categoryIds;

    private String keyword;

    @Min(1)
    private Integer page = 1;

    @Min(1)
    @Max(200)
    private Integer size = 50;
}
