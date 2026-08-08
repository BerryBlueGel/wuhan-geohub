package com.wuhan.geohub.common;

import com.fasterxml.jackson.annotation.JsonInclude;

/**
 * Unified API response wrapper.
 * All controller endpoints return this type for consistent JSON structure.
 *
 * @param <T> payload type
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record Result<T>(
        int code,
        String message,
        T data,
        long timestamp
) {

    public static final int SUCCESS_CODE = 200;
    public static final int ERROR_CODE = 500;
    public static final int BAD_REQUEST_CODE = 400;
    public static final int NOT_FOUND_CODE = 404;
    public static final int UNAUTHORIZED_CODE = 401;
    public static final int FORBIDDEN_CODE = 403;
    public static final int VALIDATION_ERROR_CODE = 422;

    // ---------- Success shortcuts ----------

    public static <T> Result<T> success(T data) {
        return new Result<>(SUCCESS_CODE, "success", data, System.currentTimeMillis());
    }

    public static <T> Result<T> success(String message, T data) {
        return new Result<>(SUCCESS_CODE, message, data, System.currentTimeMillis());
    }

    public static <T> Result<T> success() {
        return new Result<>(SUCCESS_CODE, "success", null, System.currentTimeMillis());
    }

    // ---------- Error shortcuts ----------

    public static <T> Result<T> error(int code, String message) {
        return new Result<>(code, message, null, System.currentTimeMillis());
    }

    public static <T> Result<T> error(String message) {
        return new Result<>(ERROR_CODE, message, null, System.currentTimeMillis());
    }

    public static <T> Result<T> badRequest(String message) {
        return new Result<>(BAD_REQUEST_CODE, message, null, System.currentTimeMillis());
    }

    public static <T> Result<T> notFound(String message) {
        return new Result<>(NOT_FOUND_CODE, message, null, System.currentTimeMillis());
    }

    public static <T> Result<T> unauthorized(String message) {
        return new Result<>(UNAUTHORIZED_CODE, message != null ? message : "Unauthorized", null, System.currentTimeMillis());
    }

    public static <T> Result<T> forbidden(String message) {
        return new Result<>(FORBIDDEN_CODE, message != null ? message : "Forbidden", null, System.currentTimeMillis());
    }

    public static <T> Result<T> validationError(String message) {
        return new Result<>(VALIDATION_ERROR_CODE, message, null, System.currentTimeMillis());
    }
}
