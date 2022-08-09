package com.n0ts.blog.handler;

import cn.hutool.core.util.StrUtil;
import com.n0ts.blog.enums.ResponseStatusEnum;
import com.n0ts.blog.exception.CustomException;
import com.n0ts.blog.model.ResponseResult;
import org.springframework.validation.BindException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import javax.validation.ConstraintViolation;
import javax.validation.ConstraintViolationException;
import java.util.Set;
import java.util.StringJoiner;

/**
 * 全局异常捕获
 */
@RestControllerAdvice
public class GlobalExceptionHandler {
    /**
     * 捕获所有除下面以外所有异常
     */
    @ExceptionHandler(value = Exception.class)
    public ResponseResult runtimeException(Exception e) {
        System.out.println("============ 服务器出错了哥 ============\n" + e.getMessage() + "\n" +
                "====================================");
        return ResponseResult.FAIL(ResponseStatusEnum.SERVER_ERROR.getMsg(), ResponseStatusEnum.SERVER_ERROR);
    }

    /**
     * 自定义异常捕获
     *
     * @param e CustomException
     * @return 失败错误
     */
    @ExceptionHandler(CustomException.class)
    public ResponseResult customeExceptionHandler(CustomException e) {
        return ResponseResult.FAIL(e.getMessage(), e.getStatus());
    }

    /**
     * 参数校验异常
     */
    @ExceptionHandler(value = MethodArgumentNotValidException.class)
    public ResponseResult methodArgumentNotValidException(MethodArgumentNotValidException e) {
        FieldError fieldError = e.getFieldError();
        if (fieldError != null && StrUtil.isNotBlank(fieldError.getDefaultMessage())) {
            return ResponseResult.FAIL(fieldError.getDefaultMessage(), ResponseStatusEnum.BAD_REQUEST);
        } else {
            return ResponseResult.FAIL("参数错误", ResponseStatusEnum.BAD_REQUEST);
        }
    }

    /**
     * 参数校验异常
     */
    @ExceptionHandler(value = BindException.class)
    public ResponseResult bindException(BindException e) {
        FieldError fieldError = e.getFieldError();
        if (fieldError != null && StrUtil.isNotBlank(fieldError.getDefaultMessage())) {
            return ResponseResult.FAIL(fieldError.getDefaultMessage(), ResponseStatusEnum.BAD_REQUEST);
        } else {
            return ResponseResult.FAIL("参数错误", ResponseStatusEnum.BAD_REQUEST);
        }
    }

    /**
     * 参数校验异常
     */
    @ExceptionHandler(value = ConstraintViolationException.class)
    public ResponseResult constraintViolationExceptionException(ConstraintViolationException e) {
        Set<ConstraintViolation<?>> constraintViolations = e.getConstraintViolations();
        StringJoiner sj = new StringJoiner(",");
        for (ConstraintViolation<?> constraintViolation : constraintViolations) {
            sj.add(constraintViolation.getMessage());
        }
        return ResponseResult.FAIL(sj.toString(), ResponseStatusEnum.BAD_REQUEST);
    }
}
