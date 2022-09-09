package com.n0ts.blog.model.entity;

import com.baomidou.mybatisplus.annotation.FieldFill;
import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import java.io.Serializable;
import java.time.LocalDateTime;
import io.swagger.annotations.ApiModel;
import io.swagger.annotations.ApiModelProperty;
import lombok.Getter;
import lombok.Setter;

/**
 * <p>
 * 评论
 * </p>
 *
 * @author N0ts
 * @since 2022-07-03
 */
@Getter
@Setter
@ApiModel(value = "Comments对象", description = "评论")
public class Comments implements Serializable {

    private static final long serialVersionUID = 1L;

    @ApiModelProperty("评论 ID")
    @TableId(value = "id", type = IdType.AUTO)
    private Integer id;

    @ApiModelProperty("文章 ID")
    private Integer articleId;

    @ApiModelProperty("回复评论 ID（没有则为评论文章）")
    private Integer commentId;

    @ApiModelProperty("评论内容")
    private String content;

    @ApiModelProperty("评论用户 ID")
    private Integer userId;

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
