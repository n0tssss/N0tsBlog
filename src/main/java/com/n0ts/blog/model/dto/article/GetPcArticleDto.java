package com.n0ts.blog.model.dto.article;

import io.swagger.annotations.ApiModel;
import io.swagger.annotations.ApiModelProperty;
import lombok.Data;

import javax.validation.constraints.NotNull;

/**
 * 获取文章列表参数
 *
 * @author N0ts
 * @date 2022/08/30 17:21
 **/
@Data
@ApiModel(description = "获取文章详情参数")
public class GetPcArticleDto {
    @ApiModelProperty(value = "文章 ID", required = true, example = "1")
    @NotNull(message = "文章 ID 不能为空")
    private Integer id;

    @ApiModelProperty("文章密码")
    private String password;
}
