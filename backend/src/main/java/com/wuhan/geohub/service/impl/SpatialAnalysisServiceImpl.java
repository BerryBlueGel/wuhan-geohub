package com.wuhan.geohub.service.impl;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.wuhan.geohub.dto.*;
import com.wuhan.geohub.entity.AnalysisLog;
import com.wuhan.geohub.mapper.AnalysisLogMapper;
import com.wuhan.geohub.mapper.PoiMapper;
import com.wuhan.geohub.service.SpatialAnalysisService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.locationtech.jts.geom.Coordinate;
import org.locationtech.jts.geom.GeometryFactory;
import org.locationtech.jts.geom.Point;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class SpatialAnalysisServiceImpl implements SpatialAnalysisService {

    private final PoiMapper poiMapper;
    private final AnalysisLogMapper analysisLogMapper;
    private final ObjectMapper objectMapper;
    private static final GeometryFactory GEOM_FACTORY = new GeometryFactory();

    @Override
    public SpatialResultDTO bufferAnalysis(BufferRequestDTO dto, Integer turfCount, Double turfTimeMs) {
        long startTime = System.nanoTime();

        List<PoiDTO> pois = poiMapper.findByBuffer(
                dto.getCenterLon(), dto.getCenterLat(),
                dto.getRadiusMeters(), dto.getCategoryIds());

        double postgisTimeMs = (System.nanoTime() - startTime) / 1_000_000.0;

        // Build category stats
        Map<String, Long> categoryStats = pois.stream()
                .collect(Collectors.groupingBy(
                        p -> p.getCategoryName() != null ? p.getCategoryName() : "未知",
                        LinkedHashMap::new,
                        Collectors.counting()));

        // Build GeoJSON features
        List<Map<String, Object>> features = pois.stream()
                .map(this::poiToFeature)
                .collect(Collectors.toList());

        // Build analysis geometry GeoJSON for display (circle)
        String analysisGeomJson = buildCircleGeoJson(dto.getCenterLon(), dto.getCenterLat(), dto.getRadiusMeters());

        // Log the analysis
        logAnalysis("buffer", dto.getCenterLon(), dto.getCenterLat(), dto.getRadiusMeters(),
                null, turfCount, turfTimeMs, pois.size(), postgisTimeMs);

        return SpatialResultDTO.builder()
                .totalCount((long) pois.size())
                .categoryStats(categoryStats)
                .features(features)
                .timeMs(postgisTimeMs)
                .analysisType("buffer")
                .analysisGeomGeoJson(analysisGeomJson)
                .build();
    }

    @Override
    public SpatialResultDTO withinPolygon(PolygonRequestDTO dto, Integer turfCount, Double turfTimeMs) {
        long startTime = System.nanoTime();

        List<PoiDTO> pois = poiMapper.findByPolygon(dto.getGeoJson(), dto.getCategoryIds());

        double postgisTimeMs = (System.nanoTime() - startTime) / 1_000_000.0;

        Map<String, Long> categoryStats = pois.stream()
                .collect(Collectors.groupingBy(
                        p -> p.getCategoryName() != null ? p.getCategoryName() : "未知",
                        LinkedHashMap::new,
                        Collectors.counting()));

        List<Map<String, Object>> features = pois.stream()
                .map(this::poiToFeature)
                .collect(Collectors.toList());

        logAnalysis("within_polygon", null, null, null,
                dto.getGeoJson(), turfCount, turfTimeMs, pois.size(), postgisTimeMs);

        return SpatialResultDTO.builder()
                .totalCount((long) pois.size())
                .categoryStats(categoryStats)
                .features(features)
                .timeMs(postgisTimeMs)
                .analysisType("within_polygon")
                .analysisGeomGeoJson(dto.getGeoJson())
                .build();
    }

    @Override
    public SpatialResultDTO withinCircle(CircleRequestDTO dto, Integer turfCount, Double turfTimeMs) {
        long startTime = System.nanoTime();

        List<PoiDTO> pois = poiMapper.findByCircle(
                dto.getCenterLon(), dto.getCenterLat(),
                dto.getRadiusMeters(), dto.getCategoryIds());

        double postgisTimeMs = (System.nanoTime() - startTime) / 1_000_000.0;

        Map<String, Long> categoryStats = pois.stream()
                .collect(Collectors.groupingBy(
                        p -> p.getCategoryName() != null ? p.getCategoryName() : "未知",
                        LinkedHashMap::new,
                        Collectors.counting()));

        List<Map<String, Object>> features = pois.stream()
                .map(this::poiToFeature)
                .collect(Collectors.toList());

        String analysisGeomJson = buildCircleGeoJson(dto.getCenterLon(), dto.getCenterLat(), dto.getRadiusMeters());

        logAnalysis("within_circle", dto.getCenterLon(), dto.getCenterLat(), dto.getRadiusMeters(),
                null, turfCount, turfTimeMs, pois.size(), postgisTimeMs);

        return SpatialResultDTO.builder()
                .totalCount((long) pois.size())
                .categoryStats(categoryStats)
                .features(features)
                .timeMs(postgisTimeMs)
                .analysisType("within_circle")
                .analysisGeomGeoJson(analysisGeomJson)
                .build();
    }

    private Map<String, Object> poiToFeature(PoiDTO poi) {
        Map<String, Object> feature = new LinkedHashMap<>();
        feature.put("type", "Feature");

        Map<String, Object> properties = new LinkedHashMap<>();
        properties.put("id", poi.getId());
        properties.put("name", poi.getName());
        properties.put("categoryName", poi.getCategoryName());
        properties.put("categoryColor", poi.getCategoryColor());
        properties.put("address", poi.getAddress());
        properties.put("districtName", poi.getDistrictName());
        properties.put("source", poi.getSource());
        feature.put("properties", properties);

        Map<String, Object> geometry = new LinkedHashMap<>();
        geometry.put("type", "Point");
        geometry.put("coordinates", new double[]{poi.getLon(), poi.getLat()});
        feature.put("geometry", geometry);

        return feature;
    }

    private String buildCircleGeoJson(Double lon, Double lat, Double radiusMeters) {
        int numPoints = 64;
        List<List<Double>> coordinates = new ArrayList<>();

        // Approximate circle in degrees (Wuhan latitude ~30.5)
        double latDegPerMeter = 1.0 / 111320.0;
        double lonDegPerMeter = 1.0 / (111320.0 * Math.cos(Math.toRadians(lat)));

        for (int i = 0; i <= numPoints; i++) {
            double angle = 2.0 * Math.PI * i / numPoints;
            double dx = radiusMeters * Math.cos(angle);
            double dy = radiusMeters * Math.sin(angle);
            coordinates.add(List.of(lon + dx * lonDegPerMeter, lat + dy * latDegPerMeter));
        }
        // Close the ring
        coordinates.add(coordinates.get(0));

        Map<String, Object> geom = new LinkedHashMap<>();
        geom.put("type", "Polygon");
        geom.put("coordinates", List.of(coordinates));

        try {
            return objectMapper.writeValueAsString(geom);
        } catch (Exception e) {
            return "{}";
        }
    }

    private void logAnalysis(String type, Double lon, Double lat, Double radius,
                              String polygonGeoJson, Integer turfCount, Double turfTimeMs,
                              int postgisCount, double postgisTimeMs) {
        try {
            String requestParams = buildRequestParams(type, lon, lat, radius, polygonGeoJson);
            AnalysisLog logEntry = AnalysisLog.builder()
                    .analysisType(type)
                    .centerGeom(lon != null && lat != null
                            ? GEOM_FACTORY.createPoint(new Coordinate(lon, lat))
                            : null)
                    .radiusM(radius)
                    .turfCount(turfCount)
                    .turfTimeMs(turfTimeMs)
                    .postgisCount(postgisCount)
                    .postgisTimeMs(postgisTimeMs)
                    .requestParams(requestParams)
                    .build();
            analysisLogMapper.insert(logEntry);
        } catch (Exception e) {
            log.error("Failed to insert analysis log", e);
        }
    }

    /**
     * Build a JSON summary of the analysis request parameters.
     * Records analysis type, coordinates, radius, polygon geometry metadata,
     * and category filters — never secrets or headers.
     */
    private String buildRequestParams(String type, Double lon, Double lat, Double radius,
                                       String polygonGeoJson) {
        Map<String, Object> params = new LinkedHashMap<>();
        params.put("analysisType", type);

        if (lon != null && lat != null) {
            params.put("centerLon", lon);
            params.put("centerLat", lat);
        }
        if (radius != null) {
            params.put("radiusMeters", radius);
        }
        if (polygonGeoJson != null && !polygonGeoJson.isBlank()) {
            params.put("polygonSummary", summarizeGeoJsonPolygon(polygonGeoJson));
        }

        try {
            return objectMapper.writeValueAsString(params);
        } catch (Exception e) {
            return "{}";
        }
    }

    /**
     * Extract a safe summary of a GeoJSON polygon: geometry type and vertex count.
     * Avoids storing the full polygon string in the log.
     */
    @SuppressWarnings("unchecked")
    private Map<String, Object> summarizeGeoJsonPolygon(String geoJson) {
        Map<String, Object> summary = new LinkedHashMap<>();
        try {
            Map<String, Object> parsed = objectMapper.readValue(geoJson, Map.class);
            summary.put("geometryType", parsed.getOrDefault("type", "unknown"));

            Object coords = parsed.get("coordinates");
            if (coords instanceof List) {
                List<?> outer = (List<?>) coords;
                if (!outer.isEmpty() && outer.get(0) instanceof List) {
                    List<?> ring = (List<?>) outer.get(0);
                    summary.put("vertexCount", ring.size());
                }
            }
        } catch (Exception e) {
            summary.put("geometryType", "unparseable");
        }
        return summary;
    }
}
