package com.wuhan.geohub.service.impl;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.wuhan.geohub.dto.PoiDTO;
import com.wuhan.geohub.exception.BusinessException;
import com.wuhan.geohub.mapper.PoiMapper;
import com.wuhan.geohub.service.ExportService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class ExportServiceImpl implements ExportService {

    private final PoiMapper poiMapper;
    private final ObjectMapper objectMapper;

    private static final int MAX_EXPORT_COUNT = 10_000;

    @Override
    public String exportCSV(Double minLon, Double minLat, Double maxLon, Double maxLat, List<Long> categoryIds) {
        List<PoiDTO> pois = poiMapper.findByBbox(minLon, minLat, maxLon, maxLat, categoryIds, null);

        if (pois.size() > MAX_EXPORT_COUNT) {
            throw new BusinessException(400,
                    String.format("导出数量 (%d) 超过上限 (%d)，请缩小范围", pois.size(), MAX_EXPORT_COUNT));
        }

        StringBuilder sb = new StringBuilder();
        // BOM for Excel UTF-8 compatibility
        sb.append('﻿');
        sb.append("name,category,address,district,source,latitude,longitude\n");

        for (PoiDTO poi : pois) {
            sb.append(sanitizeCSV(poi.getName())).append(',');
            sb.append(sanitizeCSV(poi.getCategoryName())).append(',');
            sb.append(sanitizeCSV(poi.getAddress())).append(',');
            sb.append(sanitizeCSV(poi.getDistrictName())).append(',');
            sb.append(sanitizeCSV(poi.getSource())).append(',');
            sb.append(poi.getLat()).append(',');
            sb.append(poi.getLon()).append('\n');
        }

        return sb.toString();
    }

    @Override
    public String exportGeoJSON(Double minLon, Double minLat, Double maxLon, Double maxLat,
                                 String polygonGeoJson, List<Long> categoryIds) {
        List<PoiDTO> pois;
        if (polygonGeoJson != null && !polygonGeoJson.isBlank()) {
            pois = poiMapper.findByPolygon(polygonGeoJson, categoryIds);
        } else {
            pois = poiMapper.findByBbox(minLon, minLat, maxLon, maxLat, categoryIds, null);
        }

        if (pois.size() > MAX_EXPORT_COUNT) {
            throw new BusinessException(400,
                    String.format("导出数量 (%d) 超过上限 (%d)，请缩小范围", pois.size(), MAX_EXPORT_COUNT));
        }

        List<Map<String, Object>> features = new ArrayList<>();
        for (PoiDTO poi : pois) {
            Map<String, Object> feature = new LinkedHashMap<>();
            feature.put("type", "Feature");

            Map<String, Object> properties = new LinkedHashMap<>();
            properties.put("id", poi.getId());
            properties.put("name", poi.getName());
            properties.put("category", poi.getCategoryName());
            properties.put("address", poi.getAddress());
            properties.put("district", poi.getDistrictName());
            properties.put("source", poi.getSource());
            feature.put("properties", properties);

            Map<String, Object> geometry = new LinkedHashMap<>();
            geometry.put("type", "Point");
            geometry.put("coordinates", new double[]{poi.getLon(), poi.getLat()});
            feature.put("geometry", geometry);

            features.add(feature);
        }

        Map<String, Object> featureCollection = new LinkedHashMap<>();
        featureCollection.put("type", "FeatureCollection");
        featureCollection.put("features", features);

        try {
            return objectMapper.writeValueAsString(featureCollection);
        } catch (Exception e) {
            throw new BusinessException(500, "GeoJSON 序列化失败: " + e.getMessage());
        }
    }

    /**
     * Sanitize CSV cell value to prevent formula injection.
     * Prefix '=', '+', '-', '@' are escaped with a leading single quote.
     */
    private String sanitizeCSV(String value) {
        if (value == null || value.isEmpty()) {
            return "\"\"";
        }
        String escaped = value.replace("\"", "\"\"");
        char first = escaped.charAt(0);
        if (first == '=' || first == '+' || first == '-' || first == '@') {
            escaped = "'" + escaped;
        }
        return "\"" + escaped + "\"";
    }
}
