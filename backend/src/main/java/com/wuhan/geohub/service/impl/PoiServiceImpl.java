package com.wuhan.geohub.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.wuhan.geohub.common.PageResult;
import com.wuhan.geohub.dto.PoiDTO;
import com.wuhan.geohub.dto.PoiQueryDTO;
import com.wuhan.geohub.entity.Poi;
import com.wuhan.geohub.mapper.PoiMapper;
import com.wuhan.geohub.service.PoiService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.locationtech.jts.geom.Point;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class PoiServiceImpl implements PoiService {

    private final PoiMapper poiMapper;
    private final ObjectMapper objectMapper;

    @Override
    public PageResult<PoiDTO> queryPois(PoiQueryDTO dto) {
        List<Double> bbox = dto.getBbox();
        List<Long> categoryIds = dto.getCategoryIds();
        String keyword = dto.getKeyword();

        // Count total
        long total = poiMapper.countByBboxAndCategories(
                bbox.get(0), bbox.get(1), bbox.get(2), bbox.get(3),
                categoryIds, keyword);

        // Query page
        List<PoiDTO> records = poiMapper.findByBbox(
                bbox.get(0), bbox.get(1), bbox.get(2), bbox.get(3),
                categoryIds, keyword);

        // Manual pagination (we query all for the bbox, then paginate in app)
        int page = dto.getPage() != null ? dto.getPage() : 1;
        int size = dto.getSize() != null ? dto.getSize() : 50;
        int fromIndex = (page - 1) * size;
        int toIndex = Math.min(fromIndex + size, records.size());

        List<PoiDTO> pagedRecords;
        if (fromIndex >= records.size()) {
            pagedRecords = List.of();
        } else {
            pagedRecords = records.subList(fromIndex, toIndex);
        }

        long pages = (total + size - 1) / size;

        return PageResult.of(total, pages, page, size, pagedRecords);
    }

    @Override
    public PoiDTO getPoiById(Long id) {
        Poi poi = poiMapper.selectById(id);
        if (poi == null) return null;
        return toDTO(poi);
    }

    private PoiDTO toDTO(Poi poi) {
        PoiDTO.PoiDTOBuilder builder = PoiDTO.builder()
                .id(poi.getId())
                .name(poi.getName())
                .categoryId(poi.getCategoryId())
                .address(poi.getAddress())
                .districtId(poi.getDistrictId())
                .source(poi.getSource());

        if (poi.getGeom() != null) {
            Point point = poi.getGeom();
            builder.lon(point.getX());
            builder.lat(point.getY());
        }

        if (poi.getTags() != null) {
            try {
                Map<String, Object> tags = objectMapper.readValue(poi.getTags(), new TypeReference<>() {});
                builder.tags(tags);
            } catch (Exception e) {
                log.warn("Failed to parse tags JSON for POI {}", poi.getId(), e);
            }
        }

        return builder.build();
    }
}
