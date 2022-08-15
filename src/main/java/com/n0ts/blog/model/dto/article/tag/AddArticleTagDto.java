package com.n0ts.blog.model.dto.article.tag;

import io.swagger.annotations.ApiModel;
import io.swagger.annotations.ApiModelProperty;
import lombok.Data;

import javax.validation.constraints.NotBlank;

@Data
@ApiModel(description = "添加文章标签参数")
public class AddArticleTagDto {
    @ApiModelProperty(value = "标签名字", required = true, example = "日常")
    @NotBlank(message = "标签名字不能为空")
    private String name;

    @ApiModelProperty(value = "别名（URL用，英文数字即可）", required = true, example = "daily")
    @NotBlank(message = "别名不能为空")
    private String alias;
}
