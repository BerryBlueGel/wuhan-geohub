package com.wuhan.geohub.vo;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CategoryStatVO {

    private Long categoryId;
    private String categoryName;
    private String categoryColor;
    private Long count;
}
