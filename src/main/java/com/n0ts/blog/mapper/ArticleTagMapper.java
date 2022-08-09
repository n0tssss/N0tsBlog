package com.n0ts.blog.mapper;

import com.n0ts.blog.model.entity.ArticleTag;
import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.n0ts.blog.model.entity.Articles;

import java.util.List;

/**
 * <p>
 * 文章标签 Mapper 接口
 * </p>
 *
 * @author N0ts
 * @since 2022-07-03
 */
public interface ArticleTagMapper extends BaseMapper<ArticleTag> {

    List<Articles> isArticleTagExistByRegExp(String regexp);
}
