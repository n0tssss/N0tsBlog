package com.n0ts.blog.model.dto.comment;

import io.swagger.annotations.ApiModel;
import io.swagger.annotations.ApiModelProperty;
import lombok.Data;

import javax.validation.constraints.NotBlank;
import javax.validation.constraints.NotNull;

/**
 * 修改评论参数
 *
 * @author N0ts
 * @date 2022/09/09 09:10
 **/
@Data
@ApiModel(description = "修改评论参数")
public class UpdateCommentDto {
    @ApiModelProperty(value = "评论 ID", required = true, example = "1")
    @NotNull(message = "评论 ID 不能为空")
    private Integer id;

    @ApiModelProperty(value = "评论内容", required = true, example = "这是一条评论")
    @NotBlank(message = "评论内容不能为空")
    private String content;

    @ApiModelProperty(value = "审核是否通过", required = true, example = "true")
    @NotNull(message = "审核是否通过不能为空")
    private Boolean examine;

    @ApiModelProperty(value = "文章内置顶", required = true, example = "false")
    @NotNull(message = "文章内置顶不能为空")
    private Boolean top;
}
