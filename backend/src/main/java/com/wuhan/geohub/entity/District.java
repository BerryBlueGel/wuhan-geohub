package com.wuhan.geohub.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import com.wuhan.geohub.config.typehandler.JtsMultiPolygonTypeHandler;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.locationtech.jts.geom.MultiPolygon;

import java.time.OffsetDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@TableName(value = "district", autoResultMap = true)
public class District {

    @TableId(type = IdType.AUTO)
    private Long id;

    private Integer adcode;

    private String name;

    private String level;

    @TableField("center_lon")
    private Double centerLon;

    @TableField("center_lat")
    private Double centerLat;

    @TableField("area_km2")
    private Double areaKm2;

    @TableField("reference_area_km2")
    private Double referenceAreaKm2;

    @TableField("data_source")
    private String dataSource;

    @TableField("boundary_scope")
    private String boundaryScope;

    @TableField("source_date")
    private String sourceDate;

    @TableField("osm_relation_id")
    private Long osmRelationId;

    @TableField(value = "geom", typeHandler = JtsMultiPolygonTypeHandler.class)
    private MultiPolygon geom;

    @TableField("created_at")
    private OffsetDateTime createdAt;

    @TableField("updated_at")
    private OffsetDateTime updatedAt;
}
