package com.n0ts.blog.model.entity;

import com.baomidou.mybatisplus.annotation.FieldFill;
import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import io.swagger.annotations.ApiModel;
import io.swagger.annotations.ApiModelProperty;
import lombok.Getter;
import lombok.Setter;

import java.io.Serializable;
import java.time.LocalDateTime;

/**
 * <p>
 * 链接
 * </p>
 *
 * @author N0ts
 * @since 2022-07-03
 */
@Getter
@Setter
@ApiModel(value = "Links对象", description = "链接")
public class Links implements Serializable {

    private static final long serialVersionUID = 1L;

    @ApiModelProperty("链接 ID")
    @TableId(value = "id", type = IdType.AUTO)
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

    @ApiModelProperty("是否隐藏")
    private Boolean visible;

    @ApiModelProperty("创建时间")
    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createTime;


}
