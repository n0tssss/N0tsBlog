package com.n0ts.blog.service.impl;

import com.n0ts.blog.model.entity.ArticleClassify;
import com.n0ts.blog.mapper.ArticleClassifyMapper;
import com.n0ts.blog.service.IArticleClassifyService;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import org.springframework.stereotype.Service;

/**
 * <p>
 * 文章分类 服务实现类
 * </p>
 *
 * @author N0ts
 * @since 2022-07-03
 */
@Service
public class ArticleClassifyServiceImpl extends ServiceImpl<ArticleClassifyMapper, ArticleClassify> implements IArticleClassifyService {

}
