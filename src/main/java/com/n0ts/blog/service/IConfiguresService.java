package com.n0ts.blog.service;

import com.n0ts.blog.model.dto.configure.GetConfigureDto;
import com.n0ts.blog.model.entity.Configures;
import com.baomidou.mybatisplus.extension.service.IService;

/**
 * <p>
 * 配置 服务类
 * </p>
 *
 * @author N0ts
 * @since 2022-07-03
 */
public interface IConfiguresService extends IService<Configures> {

    String getConfigures(GetConfigureDto configureDto);
}
