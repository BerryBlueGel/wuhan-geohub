package com.wuhan.geohub.common;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.util.Collections;
import java.util.List;

/**
 * Paginated result wrapper for list endpoints.
 *
 * @param <T> record type
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record PageResult<T>(
        long total,
        long pages,
        long current,
        long size,
        List<T> records
) {

    public static <T> PageResult<T> of(long total, long pages, long current, long size, List<T> records) {
        return new PageResult<>(total, pages, current, size, records != null ? records : Collections.emptyList());
    }

    public static <T> PageResult<T> of(com.baomidou.mybatisplus.core.metadata.IPage<T> page) {
        return new PageResult<>(
                page.getTotal(),
                page.getPages(),
                page.getCurrent(),
                page.getSize(),
                page.getRecords() != null ? page.getRecords() : Collections.emptyList()
        );
    }

    /**
     * Returns an empty page result for the given current page and size.
     */
    public static <T> PageResult<T> empty(long current, long size) {
        return new PageResult<>(0, 0, current, size, Collections.emptyList());
    }
}
