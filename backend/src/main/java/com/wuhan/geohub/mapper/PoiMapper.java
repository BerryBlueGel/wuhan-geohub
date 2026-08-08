package com.wuhan.geohub.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.wuhan.geohub.entity.Poi;
import com.wuhan.geohub.dto.PoiDTO;
import com.wuhan.geohub.vo.CategoryStatVO;
import com.wuhan.geohub.vo.DensityVO;
import com.wuhan.geohub.vo.DistrictStatVO;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

@Mapper
public interface PoiMapper extends BaseMapper<Poi> {

    List<PoiDTO> findByBbox(@Param("minLon") Double minLon,
                            @Param("minLat") Double minLat,
                            @Param("maxLon") Double maxLon,
                            @Param("maxLat") Double maxLat,
                            @Param("categoryIds") List<Long> categoryIds,
                            @Param("keyword") String keyword);

    List<PoiDTO> findByBuffer(@Param("lon") Double lon,
                              @Param("lat") Double lat,
                              @Param("radiusMeters") Double radiusMeters,
                              @Param("categoryIds") List<Long> categoryIds);

    List<PoiDTO> findByPolygon(@Param("polygonGeoJson") String polygonGeoJson,
                               @Param("categoryIds") List<Long> categoryIds);

    List<PoiDTO> findByCircle(@Param("lon") Double lon,
                              @Param("lat") Double lat,
                              @Param("radiusMeters") Double radiusMeters,
                              @Param("categoryIds") List<Long> categoryIds);

    List<CategoryStatVO> getCategoryStats();

    List<DistrictStatVO> getDistrictStats();

    List<DensityVO> getDensity();

    long countByBboxAndCategories(@Param("minLon") Double minLon,
                                  @Param("minLat") Double minLat,
                                  @Param("maxLon") Double maxLon,
                                  @Param("maxLat") Double maxLat,
                                  @Param("categoryIds") List<Long> categoryIds,
                                  @Param("keyword") String keyword);
}
