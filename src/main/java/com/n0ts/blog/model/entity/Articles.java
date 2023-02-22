package com.n0ts.blog.model.entity;

import com.baomidou.mybatisplus.annotation.FieldFill;
import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import java.io.Serializable;
import java.time.LocalDateTime;
import io.swagger.annotations.ApiModel;
import io.swagger.annotations.ApiModelProperty;
import lombok.Getter;
import lombok.Setter;

/**
 * <p>
 * 文章
 * </p>
 *
 * @author N0ts
 * @since 2022-07-03
 */
@Getter
@Setter
@ApiModel(value = "Articles对象", description = "文章")
public class Articles implements Serializable {

    private static final long serialVersionUID = 1L;

    @ApiModelProperty("文章 ID")
    @TableId(value = "id", type = IdType.AUTO)
    private Integer id;

    @ApiModelProperty("文章标题")
    private String title;

    @ApiModelProperty("文章内容")
    private String content;

    @ApiModelProperty("文章图片")
    private String images;

    @ApiModelProperty("文章介绍")
    private String introduction;

    @ApiModelProperty("作者（用户 ID）")
    private Integer author;

    @ApiModelProperty("浏览量")
    private Integer views;

    @ApiModelProperty("是否为草稿")
    private Boolean isDraft;

    @ApiModelProperty("页面名")
    private String pageName;

    @ApiModelProperty("访问密码")
    private String password;

    @ApiModelProperty("文章分类 ID")
    private Integer classifyId;

    @ApiModelProperty("发布日期")
    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createTime;

    @ApiModelProperty("修改日期")
    @TableField(fill = FieldFill.UPDATE)
    private LocalDateTime updateTime;


}
