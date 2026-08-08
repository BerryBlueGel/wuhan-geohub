package com.wuhan.geohub.vo;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DistrictStatVO {

    private Long districtId;
    private String districtName;
    private Integer adcode;
    private Long count;
}
