package com.n0ts.blog.service.impl;

import cn.hutool.core.bean.BeanUtil;
import cn.hutool.core.util.ObjectUtil;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.n0ts.blog.exception.CustomException;
import com.n0ts.blog.mapper.ArticleClassifyMapper;
import com.n0ts.blog.mapper.ArticleMidTagMapper;
import com.n0ts.blog.mapper.ArticleTagMapper;
import com.n0ts.blog.model.dto.article.AddArticleDto;
import com.n0ts.blog.model.dto.article.GetArticleListDto;
import com.n0ts.blog.model.entity.ArticleMidTag;
import com.n0ts.blog.model.entity.ArticleTag;
import com.n0ts.blog.model.entity.Articles;
import com.n0ts.blog.mapper.ArticlesMapper;
import com.n0ts.blog.model.vo.article.GetArticleListVo;
import com.n0ts.blog.model.vo.article.GetArticleVo;
import com.n0ts.blog.service.IArticleMidTagService;
import com.n0ts.blog.service.IArticlesService;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.n0ts.blog.utils.UserContextHolder;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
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
@Transactional(rollbackFor = Exception.class)
public class ArticlesServiceImpl extends ServiceImpl<ArticlesMapper, Articles> implements IArticlesService {
    private final ArticleClassifyMapper articleClassifyMapper;
    private final ArticleTagMapper articleTagMapper;
    private final ArticlesMapper articlesMapper;
    private final IArticleMidTagService iArticleMidTagService;
    private final ArticleMidTagMapper articleMidTagMapper;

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
        articles.setAuthor(UserContextHolder.getId());

        articlesMapper.insert(articles);

        List<ArticleMidTag> articleTags = new ArrayList<>();
        for (Integer tagId : addArticleDto.getTagId()) {
            articleTags.add(new ArticleMidTag(articles.getId(), tagId));
        }
        iArticleMidTagService.saveBatch(articleTags);

        return articles.getId();
    }

    @Override
    public IPage<GetArticleListVo> getList(GetArticleListDto getArticleListDto) {
        IPage<GetArticleListVo> articles = articlesMapper.getList(getArticleListDto.createPage(), getArticleListDto);
        List<GetArticleListVo> records = articles.getRecords();
        List<Integer> articleIds = records.stream().map(GetArticleListVo::getId).collect(Collectors.toList());
        Map<Integer, List<GetArticleListVo.articleTag>> rMap = articleMidTagMapper
                .getArticleTagListByArticleId(articleIds)
                .stream()
                .reduce(new HashMap<>(), (map, a) -> {
                    map.compute(a.getArticleId(), (k, v) -> {
                        if (v == null) {
                            v = new ArrayList<>();
                        }
                        v.add(a);
                        return v;
                    });
                    return map;
                }, (x, y) -> x);
        for (GetArticleListVo record : records) {
            record.setArticleTags(rMap.get(record.getId()));
        }
        return articles;
    }

    @Override
    public GetArticleVo getArticle(Integer id) {
        return articlesMapper.getArticle(id);
    }
}
