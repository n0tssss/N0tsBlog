package com.n0ts.blog.model.dto.comment;

import io.swagger.annotations.ApiModel;
import io.swagger.annotations.ApiModelProperty;
import lombok.Data;

import javax.validation.constraints.Email;
import javax.validation.constraints.NotBlank;
import javax.validation.constraints.NotNull;

/**
 * 添加评论参数
 *
 * @author N0ts
 * @date 2022/09/06 17:09
 **/
@Data
@ApiModel(description = "添加评论参数")
public class AddCommentDto {
    @ApiModelProperty(value = "文章 ID", required = true, example = "1")
    @NotNull(message = "文章 ID 不能为空")
    private Integer articleId;

    @ApiModelProperty("文章密码")
    private String password;

    @ApiModelProperty("回复评论 ID（没有则为评论文章）")
    private Integer commentId;

    @ApiModelProperty(value = "评论内容", required = true, example = "这是一条评论")
    @NotBlank(message = "评论内容不能为空")
    private String content;

    @ApiModelProperty(value = "访客名称", required = true, example = "xiaoming")
    @NotBlank(message = "访客名称不能为空")
    private String nickName;

    @ApiModelProperty(value = "访客邮箱", required = true, example = "nutssss@qq.com")
    @Email(message = "邮箱格式有误")
    @NotBlank(message = "访客邮箱不能为空")
    private String email;

    @ApiModelProperty("访客网站地址")
    private String url;
}
