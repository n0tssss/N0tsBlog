package com.n0ts.blog.service;

import com.baomidou.mybatisplus.extension.service.IService;
import com.n0ts.blog.model.entity.Configures;

import java.util.Map;

/**
 * <p>
 * 配置 服务类
 * </p>
 *
 * @author N0ts
 * @since 2022-07-03
 */
public interface IConfiguresService extends IService<Configures> {

    Map<String, String> getConfigures();
}
