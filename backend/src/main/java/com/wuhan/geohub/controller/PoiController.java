package com.wuhan.geohub.controller;

import com.wuhan.geohub.common.PageResult;
import com.wuhan.geohub.common.Result;
import com.wuhan.geohub.dto.PoiDTO;
import com.wuhan.geohub.dto.PoiQueryDTO;
import com.wuhan.geohub.service.PoiService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * POI (Point of Interest) REST controller.
 * Provides queried POI listing with bbox/category/keyword filters and single POI detail lookup.
 */
@Slf4j
@RestController
@RequestMapping("/api/pois")
@RequiredArgsConstructor
public class PoiController {

    private final PoiService poiService;

    /**
     * Query POIs using bounding-box, category, keyword, and pagination.
     *
     * @param bbox      comma-separated bbox: minLon,minLat,maxLon,maxLat (optional; defaults to Wuhan)
     * @param categories comma-separated category IDs (optional)
     * @param keyword   free-text search (optional)
     * @param page      1-based page number (default 1)
     * @param size      page size (default 50, max 200)
     * @return paginated POI records
     */
    @GetMapping
    public Result<PageResult<PoiDTO>> queryPois(
            @RequestParam(required = false) String bbox,
            @RequestParam(required = false) List<Long> categories,
            @RequestParam(required = false) String keyword,
            @RequestParam(defaultValue = "1") Integer page,
            @RequestParam(defaultValue = "50") Integer size) {

        log.info("GET /api/pois?bbox={}&categories={}&keyword={}&page={}&size={}",
                bbox, categories, keyword, page, size);

        // Parse bbox string into list
        List<Double> bboxList = null;
        if (bbox != null && !bbox.isBlank()) {
            String[] parts = bbox.split(",");
            if (parts.length == 4) {
                bboxList = List.of(
                        Double.parseDouble(parts[0]),
                        Double.parseDouble(parts[1]),
                        Double.parseDouble(parts[2]),
                        Double.parseDouble(parts[3]));
            }
        }

        if (bboxList == null) {
            // Default: Wuhan bounding box
            bboxList = List.of(113.7, 29.9, 115.1, 31.4);
        }

        // Enforce max page size
        if (size > 200) {
            size = 200;
        }

        PoiQueryDTO dto = PoiQueryDTO.builder()
                .bbox(bboxList)
                .categoryIds(categories)
                .keyword(keyword)
                .page(page)
                .size(size)
                .build();

        PageResult<PoiDTO> result = poiService.queryPois(dto);
        return Result.success(result);
    }

    /**
     * Retrieve full details for a single POI by its id.
     */
    @GetMapping("/{id}")
    public Result<PoiDTO> getPoi(@PathVariable Long id) {
        log.info("GET /api/pois/{}", id);
        PoiDTO poi = poiService.getPoiById(id);
        if (poi == null) {
            return Result.notFound("POI 不存在");
        }
        return Result.success(poi);
    }
}
