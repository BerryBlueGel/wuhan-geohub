package com.wuhan.geohub.dto;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PolygonRequestDTO {

    @NotNull(message = "geoJson is required")
    private String geoJson;

    private List<Long> categoryIds;
}
