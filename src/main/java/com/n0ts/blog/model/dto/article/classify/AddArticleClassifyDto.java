package com.n0ts.blog.model.dto.article.classify;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import io.swagger.annotations.ApiModel;
import io.swagger.annotations.ApiModelProperty;
import lombok.Data;

import javax.validation.constraints.NotBlank;

/**
 * 添加文章分类参数
 *
 * @author N0ts
 * @date 2022/08/15 10:53
 **/
@Data
@ApiModel(description = "添加文章分类参数")
public class AddArticleClassifyDto {
    @ApiModelProperty(value = "文章分类名字", required = true, example = "日常")
    @NotBlank(message = "文章分类名字不能为空")
    private String name;

    @ApiModelProperty(value = "别名（URL用，英文数字即可）", required = true, example = "daily")
    @NotBlank(message = "别名不能为空")
    private String alias;

    @ApiModelProperty(value = "描述", example = "这是一个日常的描述")
    private String introduce;

    @ApiModelProperty("父分类 ID")
    private Integer parentId;
}
