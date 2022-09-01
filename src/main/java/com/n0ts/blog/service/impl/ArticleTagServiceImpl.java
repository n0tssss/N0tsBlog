package com.n0ts.blog.service.impl;

import cn.hutool.core.bean.BeanUtil;
import cn.hutool.core.util.ObjectUtil;
import cn.hutool.core.util.StrUtil;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.n0ts.blog.exception.CustomException;
import com.n0ts.blog.mapper.ArticleMidTagMapper;
import com.n0ts.blog.model.dto.article.tag.AddArticleTagDto;
import com.n0ts.blog.model.dto.article.tag.GetArticleTagListDto;
import com.n0ts.blog.model.dto.article.tag.UpdateArticleTagDto;
import com.n0ts.blog.model.entity.ArticleMidTag;
import com.n0ts.blog.model.entity.ArticleTag;
import com.n0ts.blog.mapper.ArticleTagMapper;
import com.n0ts.blog.model.entity.Articles;
import com.n0ts.blog.service.IArticleTagService;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.StringJoiner;

/**
 * <p>
 * 文章标签 服务实现类
 * </p>
 *
 * @author N0ts
 * @since 2022-07-03
 */
@Service
@RequiredArgsConstructor
public class ArticleTagServiceImpl extends ServiceImpl<ArticleTagMapper, ArticleTag> implements IArticleTagService {
    private final ArticleTagMapper articleTagMapper;
    private final ArticleMidTagMapper articleMidTagMapper;

    @Override
    public void addArticleTag(AddArticleTagDto addArticleTagDto) {
        ArticleTag articleTag = articleTagMapper.selectOne(new LambdaQueryWrapper<ArticleTag>()
                .eq(ArticleTag::getName, addArticleTagDto.getName())
                .or()
                .eq(ArticleTag::getAlias, addArticleTagDto.getAlias()));
        if (ObjectUtil.isNotEmpty(articleTag)) {
            if (articleTag.getName().equals(addArticleTagDto.getName())) {
                throw new CustomException("此名字已存在，换一个名字吧");
            }
            if (articleTag.getAlias().equals(addArticleTagDto.getAlias())) {
                throw new CustomException("此别名已存在，换一个名字吧");
            }
        }

        articleTagMapper.insert(BeanUtil.copyProperties(addArticleTagDto, ArticleTag.class));
    }

    @Override
    public IPage<ArticleTag> getArticleTagList(GetArticleTagListDto getArticleTagListDto) {
        LambdaQueryWrapper<ArticleTag> wrapper = new LambdaQueryWrapper<>();
        if (StrUtil.isNotBlank(getArticleTagListDto.getName())) {
            wrapper.like(ArticleTag::getName, getArticleTagListDto.getName()).or();
        }
        if (StrUtil.isNotBlank(getArticleTagListDto.getAlias())) {
            wrapper.like(ArticleTag::getAlias, getArticleTagListDto.getAlias());
        }
        return articleTagMapper.selectPage(getArticleTagListDto.createPage(), wrapper);
    }

    @Override
    public void updateArticleTag(UpdateArticleTagDto updateArticleTagDto) {
        ArticleTag articleTag = articleTagMapper.selectOne(new LambdaQueryWrapper<ArticleTag>()
                .ne(ArticleTag::getId, updateArticleTagDto.getId())
                .and(a -> {
                    a.eq(ArticleTag::getName, updateArticleTagDto.getName())
                            .or()
                            .eq(ArticleTag::getAlias, updateArticleTagDto.getAlias());
                }));

        if (ObjectUtil.isNotEmpty(articleTag)) {
            if (articleTag.getName().equals(updateArticleTagDto.getName())) {
                throw new CustomException("此名字已存在，换一个名字吧");
            }
            if (articleTag.getAlias().equals(updateArticleTagDto.getAlias())) {
                throw new CustomException("此别名已存在，换一个名字吧");
            }
        }

        articleTagMapper.updateById(BeanUtil.copyProperties(updateArticleTagDto, ArticleTag.class));
    }

    @Override
    public void deleteBatchArticleTag(List<Integer> ids) {
        List<ArticleMidTag> articleMidTags = articleMidTagMapper.selectList(new LambdaQueryWrapper<ArticleMidTag>().in(ArticleMidTag::getTagId, ids));
        if (articleMidTags.size() > 0) {
            ArticleMidTag articleMidTag = articleMidTags.get(0);
            throw new CustomException(StrUtil.format("标签 id {} 已被文章 id {} 使用", articleMidTag.getTagId(), articleMidTag.getArticleId()));
        }

        articleTagMapper.deleteBatchIds(ids);
    }

    @Override
    public List<ArticleTag> getSelectArticleTagList(String name) {
        LambdaQueryWrapper<ArticleTag> wrapper = new LambdaQueryWrapper<>();
        wrapper.last("limit 30");
        if (StrUtil.isNotBlank(name)) {
            wrapper.like(ArticleTag::getName, name);
        }
        return articleTagMapper.selectList(wrapper);
    }
}
