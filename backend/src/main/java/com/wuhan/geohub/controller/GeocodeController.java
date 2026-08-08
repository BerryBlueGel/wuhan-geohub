package com.wuhan.geohub.controller;

import com.wuhan.geohub.common.Result;
import com.wuhan.geohub.service.GeocodeService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * Geocoding REST controller.
 * Proxies keyword search and reverse-geocode requests to the Tianditu (天地图) geocoding service.
 */
@Slf4j
@RestController
@RequestMapping("/api/geocode")
@RequiredArgsConstructor
public class GeocodeController {

    private final GeocodeService geocodeService;

    /**
     * Forward geocode: search for locations matching the given keyword.
     *
     * @param keyword search query (e.g., "黄鹤楼", "洪山区光谷广场")
     * @return Tianditu search results map
     */
    @GetMapping("/search")
    public Result<Map<String, Object>> search(@RequestParam String keyword) {
        log.info("GET /api/geocode/search?keyword={}", keyword);
        Map<String, Object> result = geocodeService.search(keyword);
        return Result.success(result);
    }

    /**
     * Reverse geocode: find the nearest address for a given coordinate.
     *
     * @param lon longitude (EPSG:4326)
     * @param lat latitude (EPSG:4326)
     * @return Tianditu reverse-geocode results map
     */
    @GetMapping("/reverse")
    public Result<Map<String, Object>> reverse(@RequestParam Double lon, @RequestParam Double lat) {
        log.info("GET /api/geocode/reverse?lon={}&lat={}", lon, lat);
        Map<String, Object> result = geocodeService.reverse(lon, lat);
        return Result.success(result);
    }
}
