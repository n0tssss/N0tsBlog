package com.n0ts.blog.service.impl;

import cn.hutool.core.bean.BeanUtil;
import cn.hutool.core.date.DateUtil;
import cn.hutool.core.util.ObjectUtil;
import cn.hutool.core.util.StrUtil;
import cn.hutool.http.HtmlUtil;
import com.alibaba.fastjson2.JSON;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.n0ts.blog.exception.CustomException;
import com.n0ts.blog.mapper.*;
import com.n0ts.blog.model.bo.TokenBo;
import com.n0ts.blog.model.dto.article.AddArticleDto;
import com.n0ts.blog.model.dto.article.GetArticleListDto;
import com.n0ts.blog.model.dto.article.GetPcArticleDto;
import com.n0ts.blog.model.dto.article.UpdateArticleDto;
import com.n0ts.blog.model.entity.ArticleMidTag;
import com.n0ts.blog.model.entity.ArticleTag;
import com.n0ts.blog.model.entity.Articles;
import com.n0ts.blog.model.entity.Configures;
import com.n0ts.blog.model.vo.article.GetArticleListVo;
import com.n0ts.blog.model.vo.article.GetArticleVo;
import com.n0ts.blog.model.vo.article.GetPcArticleListVo;
import com.n0ts.blog.model.vo.article.GetSitemapVo;
import com.n0ts.blog.service.IArticleMidTagService;
import com.n0ts.blog.service.IArticlesService;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.n0ts.blog.utils.ArticleUtil;
import com.n0ts.blog.utils.UserContextHolder;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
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
    private final ConfiguresMapper configuresMapper;

    /**
     * 检查文章数据是否合格
     *
     * @param classifyId 分类 id
     * @param tagId      标签 id
     * @param title      标题
     * @param articleId  文章 id（不传入则排除本身）
     */
    private void articleCheck(Integer classifyId, List<Integer> tagId, String title, Integer articleId) {
        // 分类是否存在
        if (ObjectUtil.isEmpty(articleClassifyMapper.selectById(classifyId))) {
            throw new CustomException("分类不存在，请重新检查");
        }
        // 标签是否存在
        if (articleTagMapper.selectList(new LambdaQueryWrapper<ArticleTag>()
                .in(ArticleTag::getId, tagId)).size() != tagId.size()) {
            throw new CustomException("部分标签不存在，请重新检查");
        }

        // 标题是否重复
        LambdaQueryWrapper<Articles> articlesLambdaQueryWrapper = new LambdaQueryWrapper<>();
        articlesLambdaQueryWrapper.eq(Articles::getTitle, title);
        if (ObjectUtil.isNotEmpty(articleId)) {
            articlesLambdaQueryWrapper.ne(Articles::getId, articleId);
        }
        if (articlesMapper.exists(articlesLambdaQueryWrapper)) {
            throw new CustomException("此标题已经存在，请换一个吧");
        }
    }

    private void articleCheck(Integer classifyId, List<Integer> tagId, String title) {
        articleCheck(classifyId, tagId, title, null);
    }

    /**
     * 批量插入与文章相关的标签
     *
     * @param tagIds    标签 id 集合
     * @param articleId 文章 id
     */
    private void insertBatchArticleMidTag(List<Integer> tagIds, Integer articleId) {
        List<ArticleMidTag> articleTags = new ArrayList<>();
        for (Integer tagId : tagIds) {
            articleTags.add(new ArticleMidTag(articleId, tagId));
        }
        iArticleMidTagService.saveBatch(articleTags);
    }

    @Override
    public Integer addArticle(AddArticleDto addArticleDto) {
        articleCheck(addArticleDto.getClassifyId(), addArticleDto.getTagId(), addArticleDto.getTitle());

        Articles articles = BeanUtil.copyProperties(addArticleDto, Articles.class);
        articles.setAuthor(UserContextHolder.getId());

        articlesMapper.insert(articles);
        insertBatchArticleMidTag(addArticleDto.getTagId(), articles.getId());

        return articles.getId();
    }

    @Override
    public IPage<GetArticleListVo> getList(GetArticleListDto getArticleListDto) {
        // 如果不是管理员则只能查询自己文章
        TokenBo userInfo = UserContextHolder.getInfo();
        if (!UserContextHolder.isAdmin()) {
            getArticleListDto.setAuthor(userInfo.getId());
        }

        IPage<GetArticleListVo> articles = articlesMapper.getList(getArticleListDto.createPage(), getArticleListDto);

        // 如果传入标题则高亮标题结果
        if (StrUtil.isNotEmpty(getArticleListDto.getTitle())) {
            articles.getRecords().forEach(article -> {
                article.setTitle(article.getTitle().replace(getArticleListDto.getTitle(), "<span style='color: red'>" + getArticleListDto.getTitle() + "</span>"));
            });
        }

        List<GetArticleListVo> records = articles.getRecords();
        if (records.size() == 0) {
            return articles;
        }

        // 根据文章 id 分类标签
        List<Integer> articleIds = records.stream().map(GetArticleListVo::getId).collect(Collectors.toList());
        Map<Integer, List<GetArticleListVo.articleTag>> rMap = articleMidTagMapper
                .getArticleTagListByArticleId(articleIds)
                .stream()
                .reduce(new HashMap<>(), (map, obj) -> {
                    map.compute(obj.getArticleId(), (key, value) -> {
                        if (value == null) {
                            value = new ArrayList<>();
                        }
                        value.add(obj);
                        return value;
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
        return articlesMapper.getArticle(id, null);
    }

    @Override
    public GetArticleVo getPcArticle(GetPcArticleDto getPcArticleDto) {
        if (ObjectUtil.isNull(getPcArticleDto.getId()) && StrUtil.isBlank(getPcArticleDto.getPageName())) {
            throw new CustomException("文章 id 不能为空");
        }
        GetArticleVo article = articlesMapper.getArticle(getPcArticleDto.getId(), getPcArticleDto.getPageName());
        ArticleUtil.checkArticlePassword(BeanUtil.copyProperties(article, Articles.class), getPcArticleDto.getPassword());
        if (article.getArticleTags() == null) {
            article.setArticleTags(new ArrayList<>());
        }
        articleMidTagMapper.getArticleTagListByArticleId(Collections.singletonList(article.getId())).forEach(articleTag -> {
            article.getArticleTags().add(articleTag);
        });
        return article;
    }

    @Override
    public void updateArticle(UpdateArticleDto updateArticleDto) {
        articleCheck(updateArticleDto.getClassifyId(),
                updateArticleDto.getTagId(),
                updateArticleDto.getTitle(),
                updateArticleDto.getId());

        Articles articles = BeanUtil.copyProperties(updateArticleDto, Articles.class);
        LambdaQueryWrapper<Articles> articlesLambdaQueryWrapper = new LambdaQueryWrapper<>();
        articlesLambdaQueryWrapper.eq(Articles::getId, updateArticleDto.getId());
        // 如果不是管理员则只能修改自己文章
        if (!UserContextHolder.isAdmin()) {
            articlesLambdaQueryWrapper.eq(Articles::getAuthor, UserContextHolder.getId());
        }
        articlesMapper.update(articles, articlesLambdaQueryWrapper);

        // 删除原有标签
        articleMidTagMapper.delete(new LambdaQueryWrapper<ArticleMidTag>().eq(ArticleMidTag::getArticleId, articles.getId()));
        insertBatchArticleMidTag(updateArticleDto.getTagId(), articles.getId());
    }

    @Override
    public void delArticle(List<Integer> articleIds) {
        if (articleIds.size() == 0) {
            throw new CustomException("要删除的文章告诉我了？");
        }
        LambdaQueryWrapper<Articles> articlesLambdaQueryWrapper = new LambdaQueryWrapper<>();
        articlesLambdaQueryWrapper.in(Articles::getId, articleIds);
        if (!UserContextHolder.isAdmin()) {
            articlesLambdaQueryWrapper.eq(Articles::getAuthor, UserContextHolder.getId());
        }
        articlesMapper.delete(articlesLambdaQueryWrapper);
    }

    @Override
    public void repairWordpressArticle() {
        List<Articles> articles = articlesMapper.selectList(null);

        // 提取文章 content 中的所有图片，用逗号分隔存入 images 字段
        for (Articles article : articles) {
            String content = article.getContent();
            List<String> images = new ArrayList<>();
            Matcher matcher = Pattern.compile("<img.*?src=[\"|\'](.*?)[\"|\'].*?>").matcher(content);
            while (matcher.find()) {
                images.add(matcher.group(1));
            }
            article.setImages(StrUtil.join(",", images));
            articlesMapper.updateById(article);
        }

        // 将文章 content 内容去掉 html 标签，存入 introduction 字段
        for (Articles article : articles) {
            String introduction = HtmlUtil.cleanHtmlTag(article.getContent());
            article.setIntroduction(introduction);
            articlesMapper.updateById(article);
        }
    }

    @Override
    public List<GetSitemapVo> getSitemap() {
        List<Articles> articles = articlesMapper.selectList(new LambdaQueryWrapper<Articles>().select(Articles::getId, Articles::getTitle, Articles::getPageName));
        List<GetSitemapVo> getSitemapVos = new ArrayList<>();
        articles.forEach(item -> {
            String loc = StrUtil.isNotBlank(item.getPageName()) ? item.getPageName() : item.getId().toString() + ".html";
            getSitemapVos.add(new GetSitemapVo(loc, item.getTitle()));
        });
        return getSitemapVos;
    }

    @Override
    public IPage<GetPcArticleListVo> getPcList(GetArticleListDto getArticleListDto) {
        IPage<GetPcArticleListVo> articles = articlesMapper.getPcList(getArticleListDto.createPage(), getArticleListDto);

        // 如果传入标题则高亮标题结果
        if (StrUtil.isNotEmpty(getArticleListDto.getTitle())) {
            articles.getRecords().forEach(article -> {
                String title = article.getTitle();
                Matcher matcher = Pattern.compile("(?i)" + getArticleListDto.getTitle()).matcher(title);
                while (matcher.find()) {
                    String group = matcher.group();
                    article.setTitle(title.replace(group, "<span style='color: red'>" + group + "</span>"));
                }
            });
        }

        // 获取文章简介字数
        Configures articleConfig = configuresMapper.selectOne(new LambdaQueryWrapper<Configures>().eq(Configures::getName, "articleIntroductionNum"));
        int articleIntroductionNum = Integer.parseInt(articleConfig.getValue());

        articles.getRecords().forEach(article -> {
            // 如果存在密码则清空内容
            if (article.getPassword()) {
                article.setIntroduction("需访问密码才可查看文章内容");
                return;
            }
            // 如果文章简介字数大于设置的字数则截取
            if (article.getIntroduction() != null && article.getIntroduction().length() > articleIntroductionNum) {
                article.setIntroduction(article.getIntroduction().substring(0, articleIntroductionNum) + "...");
            }
        });

        List<GetPcArticleListVo> records = articles.getRecords();
        if (records.size() == 0) {
            return articles;
        }

        // 根据文章 id 分类标签
        List<Integer> articleIds = records.stream().map(GetPcArticleListVo::getId).collect(Collectors.toList());
        Map<Integer, List<GetArticleListVo.articleTag>> rMap = articleMidTagMapper
                .getArticleTagListByArticleId(articleIds)
                .stream()
                .reduce(new HashMap<>(), (map, obj) -> {
                    map.compute(obj.getArticleId(), (key, value) -> {
                        if (value == null) {
                            value = new ArrayList<>();
                        }
                        value.add(obj);
                        return value;
                    });
                    return map;
                }, (x, y) -> x);
        for (GetPcArticleListVo record : records) {
            record.setArticleTags(rMap.get(record.getId()));
        }

        return articles;
    }
}
