package com.n0ts.blog.model.vo.menus;

import io.swagger.annotations.ApiModel;
import io.swagger.annotations.ApiModelProperty;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

/**
 * 菜单列表数据
 *
 * @author N0ts
 * @date 2022/10/11 14:33
 **/
@Data
@ApiModel(description = "菜单列表数据")
public class MenusListVo {
    @ApiModelProperty("菜单 id")
    private Integer id;

    @ApiModelProperty("菜单组 id")
    private Integer groupId;

    @ApiModelProperty("菜单名字")
    private String name;

    @ApiModelProperty("菜单跳转地址")
    private String url;

    @ApiModelProperty("父菜单 id")
    private Integer parentId;

    @ApiModelProperty("创建时间")
    private LocalDateTime createdTime;

    @ApiModelProperty("子菜单列表")
    private List<MenusListVo> children;
}
