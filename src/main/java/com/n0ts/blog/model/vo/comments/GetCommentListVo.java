package com.n0ts.blog.model.vo.comments;

import com.baomidou.mybatisplus.annotation.FieldFill;
import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import io.swagger.annotations.ApiModel;
import io.swagger.annotations.ApiModelProperty;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * 获取评论列表数据
 *
 * @author N0ts
 * @date 2022/09/08 14:51
 **/
@Data
@ApiModel(description = "获取评论列表数据")
public class GetCommentListVo {
    @ApiModelProperty("评论 ID")
    private Integer id;

    @ApiModelProperty("文章 ID")
    private Integer articleId;

    @ApiModelProperty("文章标题")
    private String articleTitle;

    @ApiModelProperty("回复评论 ID（没有则为评论文章）")
    private Integer commentId;

    @ApiModelProperty("评论内容")
    private String content;

    @ApiModelProperty("访客名称")
    private String nickName;

    @ApiModelProperty("评论头像")
    private String headImage;

    @ApiModelProperty("访客邮箱")
    private String email;

    @ApiModelProperty("访客网站地址")
    private String url;

    @ApiModelProperty("访客 ip")
    private String ip;

    @ApiModelProperty("访客设备信息")
    private String agent;

    @ApiModelProperty("评论时间")
    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createTime;

    @ApiModelProperty("审核是否通过")
    private Boolean examine;

    @ApiModelProperty("文章内置顶")
    private Boolean top;
}
