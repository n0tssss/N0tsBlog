package com.n0ts.blog.model.vo.links;

import io.swagger.annotations.ApiModel;
import io.swagger.annotations.ApiModelProperty;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@ApiModel(description = "获取链接列表")
public class GetLinksVo {
    @ApiModelProperty("链接 ID")
    private Integer id;

    @ApiModelProperty("链接名字")
    private String name;

    @ApiModelProperty("链接地址")
    private String url;

    @ApiModelProperty("链接描述")
    private String description;

    @ApiModelProperty("链接图片地址")
    private String image;

    @ApiModelProperty("链接打开方式")
    private String target;

    @ApiModelProperty("创建时间")
    private LocalDateTime createTime;
}
