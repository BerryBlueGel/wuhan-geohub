package com.wuhan.geohub.vo;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DensityVO {

    private Long districtId;
    private String districtName;
    private Long categoryId;
    private String categoryName;
    private Long count;
}
