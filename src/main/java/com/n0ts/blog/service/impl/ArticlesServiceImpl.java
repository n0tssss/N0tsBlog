package com.n0ts.blog.service.impl;

import com.n0ts.blog.model.entity.Articles;
import com.n0ts.blog.mapper.ArticlesMapper;
import com.n0ts.blog.service.IArticlesService;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import org.springframework.stereotype.Service;

/**
 * <p>
 * 文章 服务实现类
 * </p>
 *
 * @author N0ts
 * @since 2022-07-03
 */
@Service
public class ArticlesServiceImpl extends ServiceImpl<ArticlesMapper, Articles> implements IArticlesService {

}
