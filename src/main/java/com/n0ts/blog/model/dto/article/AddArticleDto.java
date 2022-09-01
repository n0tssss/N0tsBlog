package com.n0ts.blog.model.dto.article;

import com.baomidou.mybatisplus.annotation.FieldFill;
import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import io.swagger.annotations.ApiModel;
import io.swagger.annotations.ApiModelProperty;
import lombok.Data;

import javax.validation.constraints.NotBlank;
import javax.validation.constraints.NotNull;
import java.time.LocalDateTime;
import java.util.List;

/**
 * 发布文章参数
 *
 * @author N0ts
 * @date 2022/08/30 16:55
 **/
@Data
@ApiModel(description = "发布文章参数")
public class AddArticleDto {
    @ApiModelProperty(value = "文章标题", required = true, example = "今天天气真不戳")
    @NotBlank(message = "文章标题不能为空")
    private String title;

    @ApiModelProperty(value = "文章内容", required = true, example = "<h1>住在山里真不戳</h1>")
    @NotBlank(message = "文章内容不能为空")
    private String content;

    @ApiModelProperty(value = "是否为草稿", required = true, example = "false")
    @NotNull(message = "是否为草稿不能为空")
    private Boolean isDraft;

    @ApiModelProperty("访问密码")
    private String password;

    @ApiModelProperty(value = "文章分类 ID", required = true, example = "1")
    @NotNull(message = "文章分类 ID 不能为空")
    private Integer classifyId;

    @ApiModelProperty(value = "文章标签 ID", required = true, example = "[1,2]")
    @NotNull(message = "文章标签 ID 不能为空")
    private List<Integer> tagId;
}
