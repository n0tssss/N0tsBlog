package com.n0ts.blog.utils;

import com.n0ts.blog.model.bo.TokenBo;

/**
 * 登陆的用户信息
 */
public class UserContextHolder {
    private static final ThreadLocal<TokenBo> tokenVoThreadLocal = new InheritableThreadLocal<>();

    /**
     * 设置当前请求的用户信息
     *
     * @param tokenBo 登陆用户信息
     */
    public static void set(TokenBo tokenBo) {
        tokenVoThreadLocal.set(tokenBo);
    }

    /**
     * 获取当前请求的用户 id
     *
     * @return 用户 id
     */
    public static Integer getId() {
        TokenBo tokenBo = tokenVoThreadLocal.get();
        return tokenBo == null ? null : tokenBo.getId();
    }

    /**
     * 获取当前请求的用户信息
     *
     * @return 用户信息
     */
    public static TokenBo getInfo() {
        return tokenVoThreadLocal.get();
    }

    /**
     * 是否为管理员
     * @return boolean
     */
    public static boolean isAdmin() {
        return tokenVoThreadLocal.get().getRoleId().equals(1);
    }

    /**
     * 删除当前请求用户数据
     */
    public static void remove() {
        tokenVoThreadLocal.remove();
    }
}
