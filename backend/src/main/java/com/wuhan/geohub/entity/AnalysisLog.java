package com.wuhan.geohub.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import com.wuhan.geohub.config.typehandler.JsonbTypeHandler;
import com.wuhan.geohub.config.typehandler.JtsPointTypeHandler;
import com.wuhan.geohub.config.typehandler.JtsPolygonTypeHandler;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.locationtech.jts.geom.Point;
import org.locationtech.jts.geom.Polygon;

import java.time.OffsetDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@TableName(value = "analysis_log", autoResultMap = true)
public class AnalysisLog {

    @TableId(type = IdType.AUTO)
    private Long id;

    @TableField("analysis_type")
    private String analysisType;

    @TableField(value = "center_geom", typeHandler = JtsPointTypeHandler.class)
    private Point centerGeom;

    @TableField("radius_m")
    private Double radiusM;

    @TableField(value = "polygon_geom", typeHandler = JtsPolygonTypeHandler.class)
    private Polygon polygonGeom;

    @TableField("turf_count")
    private Integer turfCount;

    @TableField("turf_time_ms")
    private Double turfTimeMs;

    @TableField("postgis_count")
    private Integer postgisCount;

    @TableField("postgis_time_ms")
    private Double postgisTimeMs;

    @TableField(value = "request_params", typeHandler = JsonbTypeHandler.class)
    private String requestParams;

    @TableField("created_at")
    private OffsetDateTime createdAt;
}
