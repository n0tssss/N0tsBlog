package com.n0ts.blog.model.dto.menu;

import io.swagger.annotations.ApiModel;
import io.swagger.annotations.ApiModelProperty;
import lombok.Data;

/**
 * 添加菜单数据
 *
 * @author N0ts
 * @date 2022/10/11 14:15
 **/
@Data
@ApiModel(description = "添加菜单数据")
public class AddMenuDto {
    @ApiModelProperty(value = "菜单名字", required = true, example = "分类")
    private String name;

    @ApiModelProperty("菜单组 id")
    private Integer groupId;

    @ApiModelProperty(value = "菜单跳转地址")
    private String url;

    @ApiModelProperty(value = "父菜单 id")
    private Integer parentId;
}
