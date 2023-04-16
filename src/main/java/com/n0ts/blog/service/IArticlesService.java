package com.n0ts.blog.service;

import com.baomidou.mybatisplus.core.metadata.IPage;
import com.n0ts.blog.model.dto.article.AddArticleDto;
import com.n0ts.blog.model.dto.article.GetArticleListDto;
import com.n0ts.blog.model.dto.article.GetPcArticleDto;
import com.n0ts.blog.model.dto.article.UpdateArticleDto;
import com.n0ts.blog.model.entity.Articles;
import com.baomidou.mybatisplus.extension.service.IService;
import com.n0ts.blog.model.vo.article.GetArticleListVo;
import com.n0ts.blog.model.vo.article.GetArticleVo;
import com.n0ts.blog.model.vo.article.GetPcArticleListVo;
import com.n0ts.blog.model.vo.article.GetSitemapVo;

import java.util.List;

/**
 * <p>
 * 文章 服务类
 * </p>
 *
 * @author N0ts
 * @since 2022-07-03
 */
public interface IArticlesService extends IService<Articles> {

    Integer addArticle(AddArticleDto addArticleDto);

    IPage<GetArticleListVo> getList(GetArticleListDto getArticleListDto);

    IPage<GetPcArticleListVo> getPcList(GetArticleListDto getArticleListDto);

    GetArticleVo getArticle(Integer id);

    GetArticleVo getPcArticle(GetPcArticleDto getPcArticleDto);

    void updateArticle(UpdateArticleDto updateArticleDto);

    void delArticle(List<Integer> articleIds);

    void repairWordpressArticle();

    List<GetSitemapVo> getSitemap();
}
