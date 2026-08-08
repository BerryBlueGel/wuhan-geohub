package com.wuhan.geohub.vo;

import com.wuhan.geohub.dto.PoiDTO;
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
public class DualResultVO {

    private Integer turfCount;
    private Double turfTimeMs;
    private Integer postgisCount;
    private Double postgisTimeMs;
    private List<PoiDTO> features;
    private Map<String, Long> categoryStats;
}
