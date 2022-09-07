package com.n0ts.blog.enums;

import com.n0ts.blog.exception.CustomException;
import lombok.AllArgsConstructor;
import lombok.NoArgsConstructor;

import java.util.Arrays;
import java.util.Optional;

@AllArgsConstructor
@NoArgsConstructor
public enum EmailCodeEnum {
    REGISTER(1, "注册", "register:"),
    RETRIEVE_PASSWORD(2, "找回密码", "retrieve:");

    /**
     * 类型
     */
    private Integer type;

    /**
     * 名字
     */
    private String name;

    /**
     * redis key
     */
    private String key;

    public Integer getType() {
        return type;
    }

    public String getName() {
        return name;
    }

    public String getKey() {
        return key;
    }

    /**
     * 枚举是否存在
     *
     * @param type 类型
     */
    public static void checkExist(Integer type) {
        if (Arrays.stream(EmailCodeEnum.values()).noneMatch(item -> item.type.equals(type))) {
            throw new CustomException("类型不存在");
        }
    }

    /**
     * 获取类型
     * @param type 类型
     * @return 类型
     */
    public static EmailCodeEnum getKey(Integer type) {
        Optional<EmailCodeEnum> first = Arrays.stream(EmailCodeEnum.values())
                .filter(item -> item.type.equals(type))
                .findFirst();
        return first.orElseThrow(() -> new CustomException("类型不存在"));
    }
}
