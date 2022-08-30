package com.n0ts.blog.service.impl;

import cn.hutool.core.bean.BeanUtil;
import cn.hutool.core.util.ObjectUtil;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.n0ts.blog.exception.CustomException;
import com.n0ts.blog.mapper.ArticleClassifyMapper;
import com.n0ts.blog.mapper.ArticleTagMapper;
import com.n0ts.blog.model.dto.article.AddArticleDto;
import com.n0ts.blog.model.entity.ArticleClassify;
import com.n0ts.blog.model.entity.ArticleTag;
import com.n0ts.blog.model.entity.Articles;
import com.n0ts.blog.mapper.ArticlesMapper;
import com.n0ts.blog.service.IArticlesService;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.n0ts.blog.utils.UserContextHolder;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.stream.Collectors;

/**
 * <p>
 * 文章 服务实现类
 * </p>
 *
 * @author N0ts
 * @since 2022-07-03
 */
@Service
@RequiredArgsConstructor
public class ArticlesServiceImpl extends ServiceImpl<ArticlesMapper, Articles> implements IArticlesService {
    private final ArticleClassifyMapper articleClassifyMapper;
    private final ArticleTagMapper articleTagMapper;
    private final ArticlesMapper articlesMapper;

    @Override
    public Integer add(AddArticleDto addArticleDto) {
        if (ObjectUtil.isEmpty(articleClassifyMapper.selectById(addArticleDto.getClassifyId()))) {
            throw new CustomException("分类不存在，请重新检查");
        }
        if (articleTagMapper.selectList(new LambdaQueryWrapper<ArticleTag>()
                .in(ArticleTag::getId, addArticleDto.getTagId())).size() != addArticleDto.getTagId().size()) {
            throw new CustomException("部分标签不存在，请重新检查");
        }

        Articles articles = BeanUtil.copyProperties(addArticleDto, Articles.class);
        articles.setAuthor(UserContextHolder.getUserId());
        articles.setTagId(String.join(",", addArticleDto.getTagId()));

        articlesMapper.insert(articles);
        return articles.getId();
    }
}
