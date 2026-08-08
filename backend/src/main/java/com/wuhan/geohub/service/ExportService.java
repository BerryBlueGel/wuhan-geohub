package com.wuhan.geohub.service;

import java.util.List;

public interface ExportService {

    String exportCSV(Double minLon, Double minLat, Double maxLon, Double maxLat, List<Long> categoryIds);

    String exportGeoJSON(Double minLon, Double minLat, Double maxLon, Double maxLat,
                         String polygonGeoJson, List<Long> categoryIds);
}
