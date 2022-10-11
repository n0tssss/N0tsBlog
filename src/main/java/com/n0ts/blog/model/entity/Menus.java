package com.n0ts.blog.model.entity;

import java.io.Serializable;
import java.time.LocalDateTime;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import io.swagger.annotations.ApiModel;
import io.swagger.annotations.ApiModelProperty;
import lombok.Getter;
import lombok.Setter;
import org.intellij.lang.annotations.Identifier;

/**
 * <p>
 * 菜单
 * </p>
 *
 * @author N0ts
 * @since 2022-10-11
 */
@Getter
@Setter
@ApiModel(value = "Menus对象", description = "菜单")
public class Menus implements Serializable {

    private static final long serialVersionUID = 1L;

    @ApiModelProperty("菜单 id")
    @TableId(value = "id", type = IdType.AUTO)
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
}
