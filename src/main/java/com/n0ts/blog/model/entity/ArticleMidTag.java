package com.n0ts.blog.model.entity;

import com.baomidou.mybatisplus.annotation.TableName;

import java.io.Serializable;

import io.swagger.annotations.ApiModel;
import io.swagger.annotations.ApiModelProperty;
import lombok.Getter;
import lombok.Setter;
import lombok.experimental.Accessors;

/**
 * <p>
 * 文章 & 标签中间表
 * </p>
 *
 * @author N0ts
 * @since 2022-08-31
 */
@Getter
@Setter
@TableName("article_mid_tag")
@ApiModel(value = "ArticleMidTag对象", description = "文章 & 标签中间表")
public class ArticleMidTag implements Serializable {

    private static final long serialVersionUID = 1L;

    @ApiModelProperty("文章 id")
    private Integer articleId;

    @ApiModelProperty("标签 id")
    private Integer tagId;

    public ArticleMidTag() {
    }

    public ArticleMidTag(Integer articleId, Integer tagId) {
        this.articleId = articleId;
        this.tagId = tagId;
    }
}
