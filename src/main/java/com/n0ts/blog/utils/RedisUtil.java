package com.n0ts.blog.utils;

import cn.hutool.core.util.StrUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;

import java.util.concurrent.TimeUnit;

/**
 * Redis 操作
 */
@Component
@RequiredArgsConstructor
public class RedisUtil {
    private final StringRedisTemplate redisTemplate;

    /**
     * 设置 String Redis
     * @param key key
     * @param value value
     * @param time 以分钟为单位
     */
    public void set(String key, String value, Long time) {
        redisTemplate.opsForValue().set(key, value, time, TimeUnit.MINUTES);
    }

    public Long increment(String key, Long value, Long time) {
        Long increment = redisTemplate.opsForValue().increment(key, value);
        redisTemplate.expire(key, time, TimeUnit.MINUTES);
        return increment;
    }

    /**
     * 获取 String Redis
     * @param key key
     * @return String
     */
    public String get(String key) {
        return redisTemplate.opsForValue().get(key);
    }

    /**
     * 删除 Redis Key
     * @param key key
     */
    public void delete(String key) {
        redisTemplate.delete(key);
    }

    /**
     * key 是否存在
     * @param key
     * @return
     */
    public boolean exist(String key) {
        return StrUtil.isNotBlank(redisTemplate.opsForValue().get(key));
    }
}
