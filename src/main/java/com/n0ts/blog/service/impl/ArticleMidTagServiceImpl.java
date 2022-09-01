package com.n0ts.blog.service.impl;

import com.n0ts.blog.model.entity.ArticleMidTag;
import com.n0ts.blog.mapper.ArticleMidTagMapper;
import com.n0ts.blog.service.IArticleMidTagService;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import org.springframework.stereotype.Service;

/**
 * <p>
 * 文章 & 标签中间表 服务实现类
 * </p>
 *
 * @author N0ts
 * @since 2022-08-31
 */
@Service
public class ArticleMidTagServiceImpl extends ServiceImpl<ArticleMidTagMapper, ArticleMidTag> implements IArticleMidTagService {

}
