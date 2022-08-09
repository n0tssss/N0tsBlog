package com.n0ts.blog.model.dto.article.tag;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import io.swagger.annotations.ApiModel;
import io.swagger.annotations.ApiModelProperty;
import lombok.Data;

import javax.validation.constraints.NotBlank;
import javax.validation.constraints.NotNull;

@Data
@ApiModel(description = "修改文章标签参数")
public class UpdateArticleTagDto {
    @ApiModelProperty(value = "文章标签 ID", required = true, example = "1")
    @NotNull(message = "文章标签 ID 不能为空")
    private Integer id;

    @ApiModelProperty(value = "标签名字", required = true, example = "日常")
    @NotBlank(message = "标签名字不能为空")
    private String name;

    @ApiModelProperty(value = "别名（URL用，英文数字即可）", required = true, example = "daily")
    @NotBlank(message = "别名不能为空")
    private String alias;
}
