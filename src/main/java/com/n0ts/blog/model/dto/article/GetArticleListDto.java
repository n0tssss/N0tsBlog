package com.n0ts.blog.model.dto.article;

import com.baomidou.mybatisplus.annotation.FieldFill;
import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.n0ts.blog.model.dto.PageInfoDto;
import io.swagger.annotations.ApiModel;
import io.swagger.annotations.ApiModelProperty;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * 获取文章列表参数
 *
 * @author N0ts
 * @date 2022/08/30 17:21
 **/
@Data
@ApiModel(description = "获取文章列表参数")
public class GetArticleListDto extends PageInfoDto {
    @ApiModelProperty("文章 ID")
    private Integer id;

    @ApiModelProperty("文章标题")
    private String title;

    @ApiModelProperty("作者（用户 ID）")
    private Integer author;

    @ApiModelProperty("是否为草稿")
    private Boolean isDraft;

    @ApiModelProperty("文章分类 ID")
    private Integer classifyId;

    @ApiModelProperty("文章标签 ID（逗号分割）")
    private String tagId;

    @ApiModelProperty("起始时间")
    private LocalDateTime beginTime;

    @ApiModelProperty("结束日期")
    private LocalDateTime endTime;
}
