package com.n0ts.blog.model.dto.user;

import io.swagger.annotations.ApiModel;
import io.swagger.annotations.ApiModelProperty;
import lombok.Data;

import javax.validation.constraints.NotBlank;

/**
 * 注册
 *
 * @author N0ts
 * @date 2022/08/09 17:11
 **/
@Data
@ApiModel(description = "注册参数")
public class RegisterDto {
    @ApiModelProperty(value = "邮箱", required = true, example = "mail@n0ts.cn")
    @NotBlank(message = "邮箱不能为空")
    private String email;

    @ApiModelProperty(value = "邮箱验证码", required = true)
    @NotBlank(message = "邮箱验证码不能为空")
    private String emailCode;

    @ApiModelProperty(value = "账号", required = true, example = "N0ts")
    @NotBlank(message = "账号不能为空")
    private String account;

    @ApiModelProperty(value = "密码", required = true, example = "123456")
    @NotBlank(message = "密码不能为空")
    private String password;

    @ApiModelProperty(value = "确认密码", required = true, example = "123456")
    @NotBlank(message = "确认密码不能为空")
    private String confirmPassword;

    @ApiModelProperty(value = "昵称", example = "N0ts")
    private String nickName;

    @ApiModelProperty(value = "链接", example = "https://n0ts.cn")
    private String url;
}
