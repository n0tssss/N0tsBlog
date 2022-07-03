package com.n0ts.blog.enums;

import lombok.AllArgsConstructor;
import lombok.NoArgsConstructor;

@AllArgsConstructor
@NoArgsConstructor
public enum ResponseStatus {
    /**
     * 状态码信息
     */
    OK(200, "牛逼熬"),
    BAD_REQUEST(400, "姿势不对劲吧？"),
    UNAUTHENTICATED(401, "身份都给你扬了！"),
    UNAUTHORIZED(403, "心里没点逼数？"),
    NOT_FOUND(404, "拜拜我跑路了"),
    SERVER_ERROR(500, "服务器累了，休息会哥");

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
