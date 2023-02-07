package com.n0ts.blog.service.impl;

import com.alibaba.fastjson.JSON;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.n0ts.blog.mapper.ConfiguresMapper;
import com.n0ts.blog.model.entity.Configures;
import com.n0ts.blog.service.IConfiguresService;
import com.n0ts.blog.utils.RedisUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.Map;

/**
 * <p>
 * 配置 服务实现类
 * </p>
 *
 * @author N0ts
 * @since 2022-07-03
 */
@Service
@RequiredArgsConstructor
public class ConfiguresServiceImpl extends ServiceImpl<ConfiguresMapper, Configures> implements IConfiguresService {
    private final RedisUtil redisUtil;
    private final ConfiguresMapper configuresMapper;

    @Override
    public Map<String, String> getConfigures() {
        Map<String, String> result = new HashMap<>();

        String publicConfigures = redisUtil.get("configures:public");
        if (publicConfigures != null) {
            return JSON.parseObject(publicConfigures, Map.class);
        }

        configuresMapper.selectList(new LambdaQueryWrapper<Configures>().eq(Configures::getIsPublic, true)).forEach(configure -> {
            result.put(configure.getName(), configure.getValue());
        });
        redisUtil.set("configures:public", JSON.toJSONString(result), (long) (24 * 60));

        return result;
    }
}
