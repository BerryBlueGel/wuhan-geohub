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
public class PoiDTO {

    private Long id;
    private String name;
    private Long categoryId;
    private String categoryName;
    private String categoryColor;
    private String address;
    private Long districtId;
    private String districtName;
    private String source;
    private Double lon;
    private Double lat;
    private Map<String, Object> tags;
}
