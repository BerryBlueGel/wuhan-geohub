package com.wuhan.geohub.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.wuhan.geohub.entity.District;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;
import java.util.Map;

@Mapper
public interface DistrictMapper extends BaseMapper<District> {

    // All geojson queries now ONLY via XML mapper — no @Select annotations
    Map<String, Object> selectWithGeoJson(@Param("id") Long id);

    List<Map<String, Object>> selectAllWithGeoJson();

    Map<String, Object> getDistrictWithGeom(@Param("id") Long id);

    District findByPoint(@Param("lon") Double lon, @Param("lat") Double lat);
}
