package com.n0ts.blog.model.dto.comment;

import io.swagger.annotations.ApiModel;
import io.swagger.annotations.ApiModelProperty;
import lombok.Data;

/**
 * 修改评论参数
 *
 * @author N0ts
 * @date 2022/09/09 09:10
 **/
@Data
@ApiModel(description = "修改评论参数")
public class UpdateCommentDto {
    @ApiModelProperty("评论 ID")
    private Integer id;

    @ApiModelProperty("评论内容")
    private String content;

    @ApiModelProperty("访客名称")
    private String nickName;

    @ApiModelProperty("访客邮箱")
    private String email;

    @ApiModelProperty("访客网站地址")
    private String url;

    @ApiModelProperty("审核是否通过")
    private Boolean examine;

    @ApiModelProperty("文章内置顶")
    private Boolean top;
}
