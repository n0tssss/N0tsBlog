package com.n0ts.blog.model.dto.user;

import io.swagger.annotations.ApiModel;
import io.swagger.annotations.ApiModelProperty;
import lombok.Data;

import javax.validation.constraints.NotBlank;
import javax.validation.constraints.NotNull;

/**
 * 验证码
 *
 * @author N0ts
 * @date 2022/08/09 16:13
 **/
@Data
@ApiModel(description = "验证码参数")
public class GetCodeDto {
    @ApiModelProperty(value = "邮箱", required = true, example = "mail@n0ts.cn")
    @NotBlank(message = "邮箱不能为空")
    private String email;

    @ApiModelProperty(value = "验证码类型（1：注册）", required = true, example = "1")
    @NotNull(message = "验证码类型不能为空")
    private Integer type;
}
