package com.wuhan.geohub.service;

import com.wuhan.geohub.dto.BufferRequestDTO;
import com.wuhan.geohub.dto.CircleRequestDTO;
import com.wuhan.geohub.dto.PolygonRequestDTO;
import com.wuhan.geohub.dto.SpatialResultDTO;
import com.wuhan.geohub.vo.DualResultVO;

public interface SpatialAnalysisService {

    SpatialResultDTO bufferAnalysis(BufferRequestDTO dto, Integer turfCount, Double turfTimeMs);

    SpatialResultDTO withinPolygon(PolygonRequestDTO dto, Integer turfCount, Double turfTimeMs);

    SpatialResultDTO withinCircle(CircleRequestDTO dto, Integer turfCount, Double turfTimeMs);
}
