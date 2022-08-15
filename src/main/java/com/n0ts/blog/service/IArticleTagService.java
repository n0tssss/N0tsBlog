package com.n0ts.blog.service;

import com.baomidou.mybatisplus.core.metadata.IPage;
import com.n0ts.blog.model.dto.article.tag.AddArticleTagDto;
import com.n0ts.blog.model.dto.article.tag.GetArticleTagListDto;
import com.n0ts.blog.model.dto.article.tag.UpdateArticleTagDto;
import com.n0ts.blog.model.entity.ArticleTag;
import com.baomidou.mybatisplus.extension.service.IService;

import java.util.List;

/**
 * <p>
 * 文章标签 服务类
 * </p>
 *
 * @author N0ts
 * @since 2022-07-03
 */
public interface IArticleTagService extends IService<ArticleTag> {

    void addArticleTag(AddArticleTagDto addArticleTagDto);

    IPage<ArticleTag> getArticleTagList(GetArticleTagListDto getArticleTagListDto);

    void updateArticleTag(UpdateArticleTagDto updateArticleTagDto);

    void deleteBatchArticleTag(List<Integer> ids);

    List<ArticleTag> getSelectArticleTagList(String name);
}
