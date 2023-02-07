package com.n0ts.blog.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.n0ts.blog.model.dto.configure.GetConfigureDto;
import com.n0ts.blog.model.entity.Configures;
import com.n0ts.blog.mapper.ConfiguresMapper;
import com.n0ts.blog.service.IConfiguresService;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.n0ts.blog.utils.RedisUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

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

    @Override
    public String getConfigures(GetConfigureDto configureDto) {
        String configureRedisValue = redisUtil.get("configures:" + configureDto.getName());
        if (configureRedisValue != null) {
            return configureRedisValue;
        }

        Configures configures = this.getOne(new LambdaQueryWrapper<Configures>().eq(Configures::getName, configureDto.getName()));
        if (configures == null) {
            return null;
        }
        redisUtil.set("configures:" + configureDto.getName(), configures.getValue(), 60L);

        return configures.getValue();
    }
}
