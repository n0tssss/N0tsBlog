package com.n0ts.blog.model.dto.article.tag;

import com.n0ts.blog.model.dto.PageInfoDto;
import io.swagger.annotations.ApiModel;
import io.swagger.annotations.ApiModelProperty;
import lombok.Data;

import javax.validation.constraints.NotBlank;

@Data
@ApiModel(description = "获取文章标签列表参数")
public class GetArticleTagListDto extends PageInfoDto {
    @ApiModelProperty(value = "标签名字", example = "日常")
    private String name;

    @ApiModelProperty(value = "别名（URL用，英文数字即可）", example = "daily")
    private String alias;
}
