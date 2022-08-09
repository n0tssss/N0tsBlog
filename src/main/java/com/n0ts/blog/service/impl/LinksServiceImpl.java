package com.n0ts.blog.service.impl;

import com.n0ts.blog.model.entity.Links;
import com.n0ts.blog.mapper.LinksMapper;
import com.n0ts.blog.service.ILinksService;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import org.springframework.stereotype.Service;

/**
 * <p>
 * 链接 服务实现类
 * </p>
 *
 * @author N0ts
 * @since 2022-07-03
 */
@Service
public class LinksServiceImpl extends ServiceImpl<LinksMapper, Links> implements ILinksService {

}
