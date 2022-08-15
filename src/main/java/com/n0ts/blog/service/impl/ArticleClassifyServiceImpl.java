package com.n0ts.blog.service.impl;

import cn.hutool.core.bean.BeanUtil;
import cn.hutool.core.util.ObjectUtil;
import cn.hutool.core.util.StrUtil;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.n0ts.blog.exception.CustomException;
import com.n0ts.blog.mapper.ArticlesMapper;
import com.n0ts.blog.model.dto.article.classify.AddArticleClassifyDto;
import com.n0ts.blog.model.dto.article.classify.GetArticleClassifyListDto;
import com.n0ts.blog.model.dto.article.classify.UpdateArticleClassifyDto;
import com.n0ts.blog.model.entity.ArticleClassify;
import com.n0ts.blog.mapper.ArticleClassifyMapper;
import com.n0ts.blog.model.entity.Articles;
import com.n0ts.blog.service.IArticleClassifyService;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

/**
 * <p>
 * 文章分类 服务实现类
 * </p>
 *
 * @author N0ts
 * @since 2022-07-03
 */
@Service
@RequiredArgsConstructor
public class ArticleClassifyServiceImpl extends ServiceImpl<ArticleClassifyMapper, ArticleClassify> implements IArticleClassifyService {
    private final ArticleClassifyMapper articleClassifyMapper;
    private final ArticlesMapper articlesMapper;

    @Override
    public void addArticleClassify(AddArticleClassifyDto addArticleClassifyDto) {
        ArticleClassify checkArticleClassifyNameExist = articleClassifyMapper.selectOne(new LambdaQueryWrapper<ArticleClassify>()
                .eq(ArticleClassify::getName, addArticleClassifyDto.getName())
                .or()
                .eq(ArticleClassify::getAlias, addArticleClassifyDto.getAlias()));
        checkExist(checkArticleClassifyNameExist, addArticleClassifyDto.getName(), addArticleClassifyDto.getAlias(), addArticleClassifyDto.getParentId());

        articleClassifyMapper.insert(BeanUtil.copyProperties(addArticleClassifyDto, ArticleClassify.class));
    }

    @Override
    public IPage<ArticleClassify> getArticleClassifyList(GetArticleClassifyListDto getArticleClassifyListDto) {
        LambdaQueryWrapper<ArticleClassify> wrapper = new LambdaQueryWrapper<>();
        if (StrUtil.isNotBlank(getArticleClassifyListDto.getName())) {
            wrapper.like(ArticleClassify::getName, getArticleClassifyListDto.getName());
        }
        if (StrUtil.isNotBlank(getArticleClassifyListDto.getAlias())) {
            wrapper.like(ArticleClassify::getAlias, getArticleClassifyListDto.getAlias());
        }
        return articleClassifyMapper.selectPage(getArticleClassifyListDto.createPage(), wrapper);
    }

    @Override
    public void updateArticleClassify(UpdateArticleClassifyDto updateArticleClassifyDto) {
        ArticleClassify checkArticleClassifyNameExist = articleClassifyMapper.selectOne(new LambdaQueryWrapper<ArticleClassify>()
                .ne(ArticleClassify::getId, updateArticleClassifyDto.getId())
                .and(a -> a.eq(ArticleClassify::getName, updateArticleClassifyDto.getName())
                        .or()
                        .eq(ArticleClassify::getAlias, updateArticleClassifyDto.getAlias())));
        checkExist(checkArticleClassifyNameExist, updateArticleClassifyDto.getName(), updateArticleClassifyDto.getAlias(), updateArticleClassifyDto.getParentId());

        articleClassifyMapper.updateById(BeanUtil.copyProperties(updateArticleClassifyDto, ArticleClassify.class));
    }

    @Override
    public void deleteArticleClassify(Integer id) {
        Long articleUse = articlesMapper.selectCount(new LambdaQueryWrapper<Articles>()
                .eq(Articles::getClassifyId, id));
        if (articleUse > 0) {
            throw new CustomException(StrUtil.format("已有 {} 篇文章正在使用此分类", articleUse));
        }

        articleClassifyMapper.deleteById(id);
    }

    @Override
    public List<ArticleClassify> getSelectArticleClassifyList(String name) {
        LambdaQueryWrapper<ArticleClassify> wrapper = new LambdaQueryWrapper<>();
        if (StrUtil.isNotBlank(name)) {
            wrapper.like(ArticleClassify::getName, name);
        }
        wrapper.last("limit 30");
        return articleClassifyMapper.selectList(wrapper);
    }

    private void checkExist(ArticleClassify checkArticleClassifyNameExist, String name, String alias, Integer parentId) {
        if (ObjectUtil.isNotEmpty(checkArticleClassifyNameExist)) {
            if (checkArticleClassifyNameExist.getName().equals(name)) {
                throw new CustomException("分类名字已存在");
            }
            if (checkArticleClassifyNameExist.getAlias().equals(alias)) {
                throw new CustomException("分类别名已存在");
            }
        }
        if (ObjectUtil.isNotEmpty(parentId) &&
                ObjectUtil.isEmpty(articleClassifyMapper.selectById(parentId))) {
            throw new CustomException("父分类不存在");
        }
    }
}
