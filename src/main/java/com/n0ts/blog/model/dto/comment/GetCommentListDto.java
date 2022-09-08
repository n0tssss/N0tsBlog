package com.n0ts.blog.model.dto.comment;

import cn.hutool.http.HttpRequest;
import cn.hutool.http.HttpResponse;
import cn.hutool.http.HttpUtil;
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
 * 获取评论列表参数
 *
 * @author N0ts
 * @date 2022/09/08 13:09
 **/
@Data
@ApiModel(description = "获取评论列表参数")
public class GetCommentListDto extends PageInfoDto {
    @ApiModelProperty("评论 ID")
    private Integer id;

    @ApiModelProperty("文章 ID")
    private Integer articleId;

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
