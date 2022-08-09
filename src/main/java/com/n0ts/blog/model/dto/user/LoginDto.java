package com.n0ts.blog.model.dto.user;

import io.swagger.annotations.ApiModel;
import io.swagger.annotations.ApiModelProperty;
import lombok.Data;

import javax.validation.constraints.NotBlank;

@Data
@ApiModel(description = "登陆参数")
public class LoginDto {
    @ApiModelProperty("用户名（登陆）")
    private String account;

    @ApiModelProperty("用户邮箱")
    private String email;

    @ApiModelProperty(value = "用户密码", required = true)
    @NotBlank(message = "请填写密码")
    private String password;
}
