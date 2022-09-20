package com.n0ts.blog.model.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import java.io.Serializable;
import java.time.LocalDateTime;
import io.swagger.annotations.ApiModel;
import io.swagger.annotations.ApiModelProperty;
import lombok.Getter;
import lombok.Setter;

/**
 * <p>
 * 日志
 * </p>
 *
 * @author N0ts
 * @since 2022-09-20
 */
@Getter
@Setter
@ApiModel(value = "Logs对象", description = "日志")
public class Logs implements Serializable {

    private static final long serialVersionUID = 1L;

    @ApiModelProperty("日志 ID")
    @TableId(value = "id", type = IdType.AUTO)
    private Integer id;

    @ApiModelProperty("请求类型")
    private String method;

    @ApiModelProperty("类名")
    private String className;

    @ApiModelProperty("方法名")
    private String fucntionName;

    @ApiModelProperty("请求地址")
    private String uri;

    @ApiModelProperty("body 数据")
    private String body;

    @ApiModelProperty("query 数据")
    private String query;

    @ApiModelProperty("用户 id")
    private Integer userId;

    @ApiModelProperty("记录时间")
    private LocalDateTime createdTime;
}
