package com.n0ts.blog.model.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import java.io.Serializable;
import io.swagger.annotations.ApiModel;
import io.swagger.annotations.ApiModelProperty;
import lombok.Getter;
import lombok.Setter;
import lombok.experimental.Accessors;

/**
 * <p>
 * 配置
 * </p>
 *
 * @author N0ts
 * @since 2022-07-03
 */
@Getter
@Setter
@Accessors(chain = true)
@ApiModel(value = "Configures对象", description = "配置")
public class Configures implements Serializable {

    private static final long serialVersionUID = 1L;

    @ApiModelProperty("配置 ID")
    @TableId(value = "id", type = IdType.AUTO)
    private Integer id;

    @ApiModelProperty("配置名字")
    private String name;

    @ApiModelProperty("介绍")
    private String introduce;

    @ApiModelProperty("配置内容")
    private String value;

    @ApiModelProperty("是否公开")
    private Boolean isPublic;


}
