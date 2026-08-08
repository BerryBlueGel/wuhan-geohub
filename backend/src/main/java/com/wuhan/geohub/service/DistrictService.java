package com.wuhan.geohub.service;

import com.wuhan.geohub.dto.DistrictDTO;

import java.util.List;
import java.util.Map;

public interface DistrictService {

    List<DistrictDTO> getAllDistricts();

    DistrictDTO getDistrictById(Long id);

    Map<String, Object> getDistrictGeoJson(Long id);

    Map<String, Object> getAllDistrictsGeoJson();

    DistrictDTO getDistrictByPoint(Double lon, Double lat);
}
