package com.n0ts.blog.service;

import com.baomidou.mybatisplus.core.metadata.IPage;
import com.n0ts.blog.model.dto.article.classify.AddArticleClassifyDto;
import com.n0ts.blog.model.dto.article.classify.GetArticleClassifyListDto;
import com.n0ts.blog.model.dto.article.classify.UpdateArticleClassifyDto;
import com.n0ts.blog.model.entity.ArticleClassify;
import com.baomidou.mybatisplus.extension.service.IService;

import java.util.List;

/**
 * <p>
 * 文章分类 服务类
 * </p>
 *
 * @author N0ts
 * @since 2022-07-03
 */
public interface IArticleClassifyService extends IService<ArticleClassify> {

    void addArticleClassify(AddArticleClassifyDto addArticleClassifyDto);

    IPage<ArticleClassify> getArticleClassifyList(GetArticleClassifyListDto getArticleClassifyListDto);

    void updateArticleClassify(UpdateArticleClassifyDto updateArticleClassifyDto);

    void deleteArticleClassify(Integer id);

    List<ArticleClassify> getSelectArticleClassifyList(String name);
}
