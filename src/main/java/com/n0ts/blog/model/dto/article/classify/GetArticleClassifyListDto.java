package com.n0ts.blog.model.dto.article.classify;

import com.n0ts.blog.model.dto.PageInfoDto;
import io.swagger.annotations.ApiModel;
import io.swagger.annotations.ApiModelProperty;
import lombok.Data;

/**
 * 获取文章分类参数
 *
 * @author N0ts
 * @date 2022/08/15 17:09
 **/
@Data
@ApiModel(description = "获取文章分类参数")
public class GetArticleClassifyListDto extends PageInfoDto {
    @ApiModelProperty("文章分类名字")
    private String name;

    @ApiModelProperty("别名（URL用，英文数字即可）")
    private String alias;
}
