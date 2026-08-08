package com.wuhan.geohub.controller;

import com.wuhan.geohub.common.Result;
import com.wuhan.geohub.service.StatisticsService;
import com.wuhan.geohub.vo.CategoryStatVO;
import com.wuhan.geohub.vo.DensityVO;
import com.wuhan.geohub.vo.DistrictStatVO;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Statistics REST controller.
 * Provides POI aggregation statistics: by category, by district, and cross-tabulated density.
 */
@Slf4j
@RestController
@RequestMapping("/api/statistics")
@RequiredArgsConstructor
public class StatisticsController {

    private final StatisticsService statisticsService;

    /**
     * POI count grouped by category.
     *
     * @return list of category statistics: id, name, color, and POI count
     */
    @GetMapping("/categories")
    public Result<List<CategoryStatVO>> getCategoryStats() {
        log.info("GET /api/statistics/categories");
        List<CategoryStatVO> stats = statisticsService.getCategoryStats();
        return Result.success(stats);
    }

    /**
     * POI count grouped by district.
     *
     * @return list of district statistics: id, name, adcode, and POI count
     */
    @GetMapping("/districts")
    public Result<List<DistrictStatVO>> getDistrictStats() {
        log.info("GET /api/statistics/districts");
        List<DistrictStatVO> stats = statisticsService.getDistrictStats();
        return Result.success(stats);
    }

    /**
     * Cross-tabulated POI density: category x district.
     *
     * @return list of density records: districtId, districtName, categoryId, categoryName, count
     */
    @GetMapping("/density")
    public Result<List<DensityVO>> getDensity() {
        log.info("GET /api/statistics/density");
        List<DensityVO> stats = statisticsService.getDensity();
        return Result.success(stats);
    }
}
