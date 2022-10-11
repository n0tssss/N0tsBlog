package com.n0ts.blog.model.dto.menu.group;

import io.swagger.annotations.ApiModel;
import io.swagger.annotations.ApiModelProperty;
import lombok.Data;

/**
 * 添加菜单组数据
 *
 * @author N0ts
 * @date 2022/10/11 13:44
 **/
@Data
@ApiModel(description = "添加菜单组数据")
public class UpdateMenuGroupDto {
    @ApiModelProperty(value = "菜单组 id", required = true, example = "1")
    private Integer id;

    @ApiModelProperty(value = "菜单组名字", required = true, example = "头部菜单")
    private String name;

    @ApiModelProperty(value = "菜单标识（API 获取）", required = true, example = "header")
    private String mark;
}
