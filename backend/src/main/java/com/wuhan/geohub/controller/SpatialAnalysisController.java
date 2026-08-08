package com.wuhan.geohub.controller;

import com.wuhan.geohub.common.Result;
import com.wuhan.geohub.dto.BufferRequestDTO;
import com.wuhan.geohub.dto.CircleRequestDTO;
import com.wuhan.geohub.dto.PolygonRequestDTO;
import com.wuhan.geohub.dto.SpatialResultDTO;
import com.wuhan.geohub.service.SpatialAnalysisService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.*;

/**
 * Spatial analysis REST controller.
 * Provides buffer, within-polygon, and within-circle spatial query endpoints.
 * All return SpatialResultDTO containing GeoJSON features and category statistics.
 */
@Slf4j
@RestController
@RequestMapping("/api/spatial")
@RequiredArgsConstructor
public class SpatialAnalysisController {

    private final SpatialAnalysisService spatialAnalysisService;

    /**
     * Buffer analysis: find all POIs within a given radius of a center point.
     *
     * @param dto       buffer parameters (center point, radius in meters, optional category filter)
     * @param turfCount  optional Turf.js client-side count (for performance comparison logging)
     * @param turfTimeMs optional Turf.js client-side execution time in ms
     * @return SpatialResultDTO with POI features and category breakdown
     */
    @PostMapping("/buffer")
    public Result<SpatialResultDTO> bufferAnalysis(
            @Valid @RequestBody BufferRequestDTO dto,
            @RequestParam(required = false) Integer turfCount,
            @RequestParam(required = false) Double turfTimeMs) {
        log.info("POST /api/spatial/buffer center=({},{}), radius={}m, categories={}",
                dto.getCenterLon(), dto.getCenterLat(), dto.getRadiusMeters(), dto.getCategoryIds());
        SpatialResultDTO result = spatialAnalysisService.bufferAnalysis(dto, turfCount, turfTimeMs);
        return Result.success(result);
    }

    /**
     * Within-polygon analysis: find all POIs within an arbitrary polygon.
     * The polygon is supplied as a GeoJSON geometry string.
     *
     * @param dto       polygon parameters (GeoJSON string, optional category filter)
     * @param turfCount  optional Turf.js client-side count
     * @param turfTimeMs optional Turf.js client-side execution time in ms
     * @return SpatialResultDTO with POI features and category breakdown
     */
    @PostMapping("/within-polygon")
    public Result<SpatialResultDTO> withinPolygon(
            @Valid @RequestBody PolygonRequestDTO dto,
            @RequestParam(required = false) Integer turfCount,
            @RequestParam(required = false) Double turfTimeMs) {
        log.info("POST /api/spatial/within-polygon categories={}", dto.getCategoryIds());
        SpatialResultDTO result = spatialAnalysisService.withinPolygon(dto, turfCount, turfTimeMs);
        return Result.success(result);
    }

    /**
     * Within-circle analysis: find all POIs within a circle defined by center and radius.
     * Similar to buffer, but semantically distinguished for API clarity.
     *
     * @param dto       circle parameters (center point, radius in meters, optional category filter)
     * @param turfCount  optional Turf.js client-side count
     * @param turfTimeMs optional Turf.js client-side execution time in ms
     * @return SpatialResultDTO with POI features and category breakdown
     */
    @PostMapping("/within-circle")
    public Result<SpatialResultDTO> withinCircle(
            @Valid @RequestBody CircleRequestDTO dto,
            @RequestParam(required = false) Integer turfCount,
            @RequestParam(required = false) Double turfTimeMs) {
        log.info("POST /api/spatial/within-circle center=({},{}), radius={}m, categories={}",
                dto.getCenterLon(), dto.getCenterLat(), dto.getRadiusMeters(), dto.getCategoryIds());
        SpatialResultDTO result = spatialAnalysisService.withinCircle(dto, turfCount, turfTimeMs);
        return Result.success(result);
    }
}
