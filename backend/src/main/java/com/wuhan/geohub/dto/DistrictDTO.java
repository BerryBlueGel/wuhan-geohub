package com.wuhan.geohub.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DistrictDTO {

    private Long id;
    private Integer adcode;
    private String name;
    private String level;
    private Double centerLon;
    private Double centerLat;
    private Double areaKm2;
    private Double referenceAreaKm2;
    private String dataSource;
    private String boundaryScope;
    private String sourceDate;
    private Long osmRelationId;
}
