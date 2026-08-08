package com.wuhan.geohub.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import com.wuhan.geohub.config.typehandler.JtsPointTypeHandler;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.locationtech.jts.geom.Point;

import java.time.OffsetDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@TableName(value = "poi", autoResultMap = true)
public class Poi {

    @TableId(type = IdType.AUTO)
    private Long id;

    private String name;

    @TableField("category_id")
    private Long categoryId;

    private String address;

    @TableField("district_id")
    private Long districtId;

    private String source;

    @TableField("source_id")
    private String sourceId;

    /**
     * JSON string of OSM tags
     */
    private String tags;

    @TableField(value = "geom", typeHandler = JtsPointTypeHandler.class)
    private Point geom;

    @TableField("created_at")
    private OffsetDateTime createdAt;

    @TableField("updated_at")
    private OffsetDateTime updatedAt;
}
