package com.n0ts.blog.model.dto.comment;

import com.n0ts.blog.model.dto.PageInfoDto;
import io.swagger.annotations.ApiModel;
import io.swagger.annotations.ApiModelProperty;
import lombok.Data;

import javax.validation.constraints.NotNull;

/**
 * 获取文章下评论参数
 *
 * @author N0ts
 * @date 2022/09/07 15:45
 **/
@Data
@ApiModel(description = "获取文章下评论参数")
public class GetArticleCommentsDto extends PageInfoDto {
    @ApiModelProperty(value = "文章 ID", required = true, example = "1")
    @NotNull(message = "文章 ID 不能为空")
    private Integer articleId;

    @ApiModelProperty("文章密码")
    private String password;
}
