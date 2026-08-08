package com.wuhan.geohub.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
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
public class BufferRequestDTO {

    @NotNull(message = "centerLon is required")
    @DecimalMin(value = "-180.0", message = "centerLon must be >= -180")
    @DecimalMax(value = "180.0", message = "centerLon must be <= 180")
    private Double centerLon;

    @NotNull(message = "centerLat is required")
    @DecimalMin(value = "-90.0", message = "centerLat must be >= -90")
    @DecimalMax(value = "90.0", message = "centerLat must be <= 90")
    private Double centerLat;

    @NotNull(message = "radiusMeters is required")
    @DecimalMin(value = "1.0", message = "radiusMeters must be > 0")
    @DecimalMax(value = "100000.0", message = "radiusMeters must be <= 100000")
    private Double radiusMeters;

    private List<Long> categoryIds;
}
