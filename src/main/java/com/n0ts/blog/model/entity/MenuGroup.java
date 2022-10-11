package com.n0ts.blog.model.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import java.io.Serializable;
import java.time.LocalDateTime;
import io.swagger.annotations.ApiModel;
import io.swagger.annotations.ApiModelProperty;
import lombok.Getter;
import lombok.Setter;

/**
 * <p>
 * 菜单组
 * </p>
 *
 * @author N0ts
 * @since 2022-10-11
 */
@Getter
@Setter
@TableName("menu_group")
@ApiModel(value = "MenuGroup对象", description = "菜单组")
public class MenuGroup implements Serializable {

    private static final long serialVersionUID = 1L;

    @ApiModelProperty("菜单组 id")
    @TableId(value = "id", type = IdType.AUTO)
    private Integer id;

    @ApiModelProperty("分类组名字")
    private String name;

    @ApiModelProperty("菜单标识（API 获取）")
    private String mark;

    @ApiModelProperty("创建时间")
    private LocalDateTime createdTime;
}
