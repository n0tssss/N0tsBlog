package com.n0ts.blog.mapper;

import com.n0ts.blog.model.entity.ArticleMidTag;
import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.n0ts.blog.model.entity.ArticleTag;
import com.n0ts.blog.model.vo.article.GetArticleListVo;
import org.apache.ibatis.annotations.Param;

import java.util.List;

/**
 * <p>
 * 文章 & 标签中间表 Mapper 接口
 * </p>
 *
 * @author N0ts
 * @since 2022-08-31
 */
public interface ArticleMidTagMapper extends BaseMapper<ArticleMidTag> {

    List<GetArticleListVo.articleTag> getArticleTagListByArticleId(@Param("ids") List<Integer> articleIds);
}
