package com.n0ts.blog.exception;

import com.n0ts.blog.enums.ResponseStatusEnum;

/**
 * 自定义异常
 */
public class CustomException extends RuntimeException {
    private final ResponseStatusEnum responseStatusEnum;

    public ResponseStatusEnum getStatus() {
        return responseStatusEnum;
    }

    public CustomException(String message, ResponseStatusEnum responseStatusEnum) {
        super(message);
        this.responseStatusEnum = responseStatusEnum;
    }

    public CustomException(String message) {
        this(message, ResponseStatusEnum.BAD_REQUEST);
    }

    public CustomException(ResponseStatusEnum responseStatusEnum) {
        super(responseStatusEnum.getMsg());
        this.responseStatusEnum = responseStatusEnum;
    }
}
