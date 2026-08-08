package com.wuhan.geohub.service.impl;

import com.wuhan.geohub.mapper.PoiMapper;
import com.wuhan.geohub.service.StatisticsService;
import com.wuhan.geohub.vo.CategoryStatVO;
import com.wuhan.geohub.vo.DensityVO;
import com.wuhan.geohub.vo.DistrictStatVO;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class StatisticsServiceImpl implements StatisticsService {

    private final PoiMapper poiMapper;

    @Override
    public List<CategoryStatVO> getCategoryStats() {
        return poiMapper.getCategoryStats();
    }

    @Override
    public List<DistrictStatVO> getDistrictStats() {
        return poiMapper.getDistrictStats();
    }

    @Override
    public List<DensityVO> getDensity() {
        return poiMapper.getDensity();
    }
}
