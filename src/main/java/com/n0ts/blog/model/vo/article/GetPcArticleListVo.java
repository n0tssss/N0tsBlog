package com.n0ts.blog.model.vo.article;

import com.baomidou.mybatisplus.annotation.FieldFill;
import com.baomidou.mybatisplus.annotation.TableField;
import io.swagger.annotations.ApiModel;
import io.swagger.annotations.ApiModelProperty;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * 前台文章列表数据
 *
 * @author N0ts
 * @date 2022/10/09 14:38
 **/
@Data
@ApiModel(description = "前台文章列表数据")
public class GetPcArticleListVo {
    @ApiModelProperty("文章 ID")
    private Integer id;

    @ApiModelProperty("文章标题")
    private String title;

    @ApiModelProperty("文章图片")
    private String images;

    @ApiModelProperty("文章简介")
    private String introduction;

    @ApiModelProperty("作者（用户 ID）")
    private Integer author;

    @ApiModelProperty("作者名字")
    private String authorName;

    @ApiModelProperty("浏览量")
    private Integer views;

    @ApiModelProperty("是否为草稿")
    private Boolean isDraft;

    @ApiModelProperty("是否需要访问密码")
    private Boolean password;

    @ApiModelProperty("文章分类 ID")
    private Integer classifyId;

    @ApiModelProperty("文章分类名字")
    private String classifyName;

    @ApiModelProperty("发布日期")
    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createTime;

    @ApiModelProperty("修改日期")
    @TableField(fill = FieldFill.UPDATE)
    private LocalDateTime updateTime;

    @ApiModelProperty("标签")
    private List<GetArticleListVo.articleTag> articleTags;

    @Data
    public static class articleTag {
        @ApiModelProperty("文章 ID")
        private Integer articleId;

        @ApiModelProperty("文章标签 ID")
        private Integer id;

        @ApiModelProperty("标签名字")
        private String name;

        @ApiModelProperty("别名（URL用，英文数字即可）")
        private String alias;
    }

    public List<String> getImages() {
        return images == null ? Collections.EMPTY_LIST : List.of(images.split(","));
    }
}
