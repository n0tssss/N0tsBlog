package com.n0ts.blog.mapper;

import com.baomidou.mybatisplus.core.metadata.IPage;
import com.n0ts.blog.model.dto.article.GetArticleListDto;
import com.n0ts.blog.model.entity.Articles;
import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.n0ts.blog.model.vo.article.GetArticleListVo;
import com.n0ts.blog.model.vo.article.GetArticleVo;
import com.n0ts.blog.model.vo.article.GetPcArticleListVo;
import org.apache.ibatis.annotations.Param;

/**
 * <p>
 * 文章 Mapper 接口
 * </p>
 *
 * @author N0ts
 * @since 2022-07-03
 */
public interface ArticlesMapper extends BaseMapper<Articles> {

    IPage<GetArticleListVo> getList(IPage<Object> page, @Param("dto") GetArticleListDto getArticleListDto);

    IPage<GetPcArticleListVo> getPcList(IPage<Object> page, @Param("dto") GetArticleListDto getArticleListDto);

    GetArticleVo getArticle(@Param("id") Integer id, @Param("pageName") String pageName);
}
