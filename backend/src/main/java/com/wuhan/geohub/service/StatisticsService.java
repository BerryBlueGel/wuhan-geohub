package com.wuhan.geohub.service;

import com.wuhan.geohub.vo.CategoryStatVO;
import com.wuhan.geohub.vo.DensityVO;
import com.wuhan.geohub.vo.DistrictStatVO;

import java.util.List;

public interface StatisticsService {

    List<CategoryStatVO> getCategoryStats();

    List<DistrictStatVO> getDistrictStats();

    List<DensityVO> getDensity();
}
