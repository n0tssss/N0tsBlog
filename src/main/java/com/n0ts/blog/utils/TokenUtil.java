package com.n0ts.blog.utils;

import cn.hutool.core.util.IdUtil;
import cn.hutool.core.util.StrUtil;
import cn.hutool.json.JSONUtil;
import com.n0ts.blog.model.bo.TokenBo;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * JWT 工具
 */
@Component
@RequiredArgsConstructor
public class TokenUtil {
    private final RedisUtil redisUtil;

    /**
     * 创建 Token
     *
     * @param tokenBo 需要的数据
     * @return Token
     */
    public String create(TokenBo tokenBo) {
        String token = IdUtil.simpleUUID() + IdUtil.simpleUUID();
        redisUtil.set("token:" + token, JSONUtil.toJsonStr(tokenBo), 2880L);
        return token;
    }
}
