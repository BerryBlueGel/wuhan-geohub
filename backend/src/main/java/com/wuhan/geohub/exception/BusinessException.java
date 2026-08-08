package com.wuhan.geohub.exception;

import lombok.Getter;

/**
 * Custom runtime exception carrying an application-level error code.
 * Thrown from service / controller layers and mapped to HTTP status
 * codes by {@link GlobalExceptionHandler}.
 */
@Getter
public class BusinessException extends RuntimeException {

    private final int code;

    public BusinessException(int code, String message) {
        super(message);
        this.code = code;
    }

    public BusinessException(String message) {
        super(message);
        this.code = 500;
    }

    public BusinessException(int code, String message, Throwable cause) {
        super(message, cause);
        this.code = code;
    }

    public BusinessException(Throwable cause) {
        super(cause.getMessage(), cause);
        this.code = 500;
    }
}
