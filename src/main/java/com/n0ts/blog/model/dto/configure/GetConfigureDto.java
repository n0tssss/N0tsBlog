package com.n0ts.blog.model.dto.configure;

import io.swagger.annotations.ApiModel;
import io.swagger.annotations.ApiModelProperty;
import lombok.Data;

import java.util.List;

/**
 * 获取配置参数
 *
 * @author N0ts
 * @date 2023/01/10 10:19
 **/
@Data
@ApiModel(description = "获取配置参数")
public class GetConfigureDto {
    @ApiModelProperty(value = "配置名称", required = true, example = "[blog_title,blog_sub_title]")
    private List<String> name;
}
