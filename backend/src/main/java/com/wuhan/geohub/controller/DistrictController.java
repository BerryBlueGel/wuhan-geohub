package com.wuhan.geohub.controller;

import com.wuhan.geohub.common.Result;
import com.wuhan.geohub.dto.DistrictDTO;
import com.wuhan.geohub.service.DistrictService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * District (administrative boundary) REST controller.
 * Handles district listing, detail lookup, GeoJSON output, and point-in-polygon queries.
 */
@Slf4j
@RestController
@RequestMapping("/api/districts")
@RequiredArgsConstructor
public class DistrictController {

    private final DistrictService districtService;

    /**
     * List all districts with basic attributes (no geometry).
     */
    @GetMapping
    public Result<List<DistrictDTO>> getAllDistricts() {
        log.info("GET /api/districts");
        List<DistrictDTO> districts = districtService.getAllDistricts();
        return Result.success(districts);
    }

    /**
     * Get a single district by id.
     */
    @GetMapping("/{id}")
    public Result<DistrictDTO> getDistrict(@PathVariable Long id) {
        log.info("GET /api/districts/{}", id);
        DistrictDTO district = districtService.getDistrictById(id);
        if (district == null) {
            return Result.notFound("行政区不存在");
        }
        return Result.success(district);
    }

    /**
     * Return all districts as a GeoJSON FeatureCollection.
     */
    @GetMapping("/geojson")
    public Result<Map<String, Object>> getAllDistrictsGeoJson() {
        log.info("GET /api/districts/geojson");
        Map<String, Object> geojson = districtService.getAllDistrictsGeoJson();
        return Result.success(geojson);
    }

    /**
     * Return one district as a GeoJSON Feature.
     */
    @GetMapping("/{id}/geojson")
    public Result<Map<String, Object>> getDistrictGeoJson(@PathVariable Long id) {
        log.info("GET /api/districts/{}/geojson", id);
        Map<String, Object> geojson = districtService.getDistrictGeoJson(id);
        if (geojson == null) {
            return Result.notFound("行政区不存在");
        }
        return Result.success(geojson);
    }

    /**
     * Find the district containing a given geographic point.
     *
     * @param lon longitude (EPSG:4326)
     * @param lat latitude (EPSG:4326)
     * @return the district that contains the point, or 404 if none
     */
    @GetMapping("/contains")
    public Result<DistrictDTO> getDistrictByPoint(@RequestParam Double lon, @RequestParam Double lat) {
        log.info("GET /api/districts/contains?lon={}&lat={}", lon, lat);
        DistrictDTO district = districtService.getDistrictByPoint(lon, lat);
        if (district == null) {
            return Result.notFound("未找到该坐标对应的行政区");
        }
        return Result.success(district);
    }
}
