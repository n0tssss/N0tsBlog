package com.n0ts.blog.model.vo.comments;

import com.baomidou.mybatisplus.annotation.FieldFill;
import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import io.swagger.annotations.ApiModelProperty;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

/**
 * 获取文章下的评论数据
 *
 * @author N0ts
 * @date 2022/09/07 15:49
 **/
@Data
public class GetArticleCommentsVo {
    @ApiModelProperty("评论 ID")
    private Integer id;

    @ApiModelProperty("评论内容")
    private String content;

    @ApiModelProperty("访客名称")
    private String nickName;

    @ApiModelProperty("访客头像")
    private String headImage;

    @ApiModelProperty("访客邮箱")
    private String email;

    @ApiModelProperty("访客网站地址")
    private String url;

    @ApiModelProperty("访客设备信息")
    private String agent;

    @ApiModelProperty("评论时间")
    private LocalDateTime createTime;

    @ApiModelProperty("回复评论")
    private List<children> children;

    @Data
    public static class children {
        @ApiModelProperty("评论 ID")
        private Integer id;

        @ApiModelProperty("评论内容")
        private String content;

        @ApiModelProperty("访客名称")
        private String nickName;

        @ApiModelProperty("访客头像")
        private String headImage;

        @ApiModelProperty("访客邮箱")
        private String email;

        @ApiModelProperty("访客网站地址")
        private String url;

        @ApiModelProperty("访客设备信息")
        private String agent;

        @ApiModelProperty("评论时间")
        private LocalDateTime createTime;
    }
}
