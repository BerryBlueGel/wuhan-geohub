package com.wuhan.geohub.controller;

import com.wuhan.geohub.dto.ExportGeoJSONRequestDTO;
import com.wuhan.geohub.service.ExportService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.util.List;

/**
 * Data export REST controller.
 * Provides CSV and GeoJSON export of POI data with optional spatial and category filters.
 */
@Slf4j
@RestController
@RequestMapping("/api/export")
@RequiredArgsConstructor
public class ExportController {

    private final ExportService exportService;

    /**
     * Export POIs as CSV.
     * Accepts optional bbox and category filter. Returns UTF-8 CSV with BOM for Excel compatibility.
     *
     * @param bbox       comma-separated bounding box: minLon,minLat,maxLon,maxLat (optional)
     * @param categories comma-separated category IDs (optional)
     * @return CSV file as downloadable byte stream
     */
    @GetMapping("/pois.csv")
    public ResponseEntity<byte[]> exportCSV(
            @RequestParam(required = false) String bbox,
            @RequestParam(required = false) List<Long> categories) {

        log.info("GET /api/export/pois.csv?bbox={}&categories={}", bbox, categories);

        // Parse bbox with Wuhan default
        Double minLon = 113.7, minLat = 29.9, maxLon = 115.1, maxLat = 31.4;
        if (bbox != null && !bbox.isBlank()) {
            String[] parts = bbox.split(",");
            if (parts.length == 4) {
                minLon = Double.parseDouble(parts[0]);
                minLat = Double.parseDouble(parts[1]);
                maxLon = Double.parseDouble(parts[2]);
                maxLat = Double.parseDouble(parts[3]);
            }
        }

        String csv = exportService.exportCSV(minLon, minLat, maxLon, maxLat, categories);
        byte[] csvBytes = csv.getBytes(StandardCharsets.UTF_8);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.parseMediaType("text/csv; charset=UTF-8"));
        headers.setContentDispositionFormData("attachment", "wuhan_pois.csv");

        return ResponseEntity.ok().headers(headers).body(csvBytes);
    }

    /**
     * Export POIs as GeoJSON FeatureCollection.
     * Accepts an optional geometry (GeoJSON polygon) in the request body for spatial filtering.
     *
     * @param dto export request with optional bbox, geometry GeoJSON polygon, and category filter
     * @return GeoJSON file as downloadable byte stream
     */
    @PostMapping("/pois.geojson")
    public ResponseEntity<byte[]> exportGeoJSON(@Valid @RequestBody ExportGeoJSONRequestDTO dto) {
        log.info("POST /api/export/pois.geojson bbox={}, geometry={}, categories={}",
                dto.getBbox(), dto.getGeometry() != null ? "(provided)" : "(none)", dto.getCategoryIds());

        // Parse bbox with Wuhan default
        Double minLon = 113.7, minLat = 29.9, maxLon = 115.1, maxLat = 31.4;
        if (dto.getBbox() != null && dto.getBbox().size() == 4) {
            minLon = dto.getBbox().get(0);
            minLat = dto.getBbox().get(1);
            maxLon = dto.getBbox().get(2);
            maxLat = dto.getBbox().get(3);
        }

        String geojson = exportService.exportGeoJSON(
                minLon, minLat, maxLon, maxLat,
                dto.getGeometry(), dto.getCategoryIds());
        byte[] bytes = geojson.getBytes(StandardCharsets.UTF_8);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.parseMediaType("application/geo+json; charset=UTF-8"));
        headers.setContentDispositionFormData("attachment", "wuhan_pois.geojson");

        return ResponseEntity.ok().headers(headers).body(bytes);
    }
}
