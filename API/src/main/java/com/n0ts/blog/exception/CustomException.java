package com.n0ts.blog.exception;

import com.n0ts.blog.enums.ResponseStatus;

/**
 * 自定义异常
 */
public class CustomException extends RuntimeException {
    private final ResponseStatus responseStatus;

    public ResponseStatus getStatus() {
        return responseStatus;
    }

    public CustomException(String message, ResponseStatus responseStatus) {
        super(message);
        this.responseStatus = responseStatus;
    }

    public CustomException(String message) {
        this(message, ResponseStatus.BAD_REQUEST);
    }

    public CustomException(ResponseStatus responseStatus) {
        super(responseStatus.getMsg());
        this.responseStatus = responseStatus;
    }
}
