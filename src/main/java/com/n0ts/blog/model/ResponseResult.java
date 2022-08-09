package com.n0ts.blog.model;

import com.n0ts.blog.enums.ResponseStatusEnum;
import io.swagger.annotations.ApiModel;
import io.swagger.annotations.ApiModelProperty;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
@ApiModel(description = "响应体")
public class ResponseResult {
    @ApiModelProperty("状态码")
    private int code;

    @ApiModelProperty("信息")
    private String msg;

    @ApiModelProperty("数据")
    private Object data;

    /**
     * 200 成功 - 带数据
     * @param data 数据
     * @return ResponseResult
     */
    public static ResponseResult OK(Object data) {
        return new ResponseResult(ResponseStatusEnum.OK.getCode(), ResponseStatusEnum.OK.getMsg(), data);
    }

    /**
     * 200 成功
     * @return ResponseResult
     */
    public static ResponseResult OK() {
        return OK(null);
    }

    /**
     * 400 错误
     * @param msg 错误信息
     * @return ResponseResult
     */
    public static ResponseResult FAIL(String msg) {
        return new ResponseResult(ResponseStatusEnum.BAD_REQUEST.getCode(), msg, null);
    }

    /**
     * 500 错误
     * @param msg 错误信息
     * @return ResponseResult
     */
    public static ResponseResult ERROR(String msg) {
        return new ResponseResult(ResponseStatusEnum.SERVER_ERROR.getCode(), msg, null);
    }

    /**
     * 自定义错误信息
     * @param msg 错误信息
     * @param responseStatusEnum 自定义状态码
     * @return ResponseResult
     */
    public static ResponseResult FAIL(String msg, ResponseStatusEnum responseStatusEnum) {
        return new ResponseResult(responseStatusEnum.getCode(), msg, null);
    }
}
