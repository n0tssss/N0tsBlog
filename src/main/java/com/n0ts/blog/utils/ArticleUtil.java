package com.n0ts.blog.utils;

import cn.hutool.core.util.ObjectUtil;
import cn.hutool.core.util.StrUtil;
import com.n0ts.blog.config.ApplicationContext;
import com.n0ts.blog.exception.CustomException;
import com.n0ts.blog.mapper.ArticlesMapper;
import com.n0ts.blog.model.entity.Articles;
import lombok.RequiredArgsConstructor;

/**
 * 文章工具
 *
 * @author N0ts
 * @date 2022/10/11 09:59
 **/
public class ArticleUtil {
    /**
     * 检查文章密码是否正确
     *
     * @param articleId 文章 id
     * @param password  密码
     * @return 文章密码是否正确
     */
    public static void checkArticlePassword(Integer articleId, String password, Articles article) {
        ArticlesMapper articlesMapper = ApplicationContext.getBean(ArticlesMapper.class);
        // 如果文章 id 与文章不存在则抛出异常
        if (ObjectUtil.isNull(article) && ObjectUtil.isNull(articleId)) {
            throw new CustomException("文章不存在");
        }
        // 如果文章不存在则获取文章
        if (ObjectUtil.isNull(article)) {
            article = articlesMapper.selectById(articleId);
        }
        // 判断文章是否存在
        if (article == null) {
            throw new CustomException("文章不存在");
        }
        // 判断文章没有密码返回 true
        if (StrUtil.isBlank(article.getPassword())) {
            return;
        }
        // 密码错误则抛出异常
        if (!article.getPassword().equals(password)) {
            throw new CustomException("文章密码错误");
        }
    }

    /**
     * 传入文章判断密码是否正确
     *
     * @param article  文章
     * @param password 密码
     */
    public static void checkArticlePassword(Articles article, String password) {
        checkArticlePassword(null, password, article);
    }

    /**
     * 传入文章 id 判断密码是否正确
     *
     * @param articleId 文章 id
     * @param password  密码
     */
    public static void checkArticlePassword(Integer articleId, String password) {
        checkArticlePassword(articleId, password, null);
    }
}
