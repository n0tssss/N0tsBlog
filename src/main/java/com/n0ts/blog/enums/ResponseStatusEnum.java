package com.n0ts.blog.enums;

import lombok.AllArgsConstructor;
import lombok.NoArgsConstructor;

@AllArgsConstructor
@NoArgsConstructor
public enum ResponseStatusEnum {
    /**
     * 状态码信息
     */
    OK(200, "成功了哥"),
    BAD_REQUEST(400, "别乱丢参数行不哥？"),
    UNAUTHENTICATED(401, "有没有权限心里没点数？"),
    UNAUTHORIZED(403, "你的 level 还没达到要求"),
    NOT_FOUND(404, "跑路了哥"),
    SERVER_ERROR(500, "服务器偷会懒，待会再试哥");

    /**
     * 状态码
     */
    private Integer code;

    /**
     * 数据
     */
    private String msg;

    public Integer getCode() {
        return code;
    }

    public String getMsg() {
        return msg;
    }
}
