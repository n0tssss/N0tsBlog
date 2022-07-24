package com.n0ts.blog.model.bo;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import io.swagger.annotations.ApiModelProperty;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * Token 用
 */
@Data
public class TokenBo {
    @ApiModelProperty("用户 ID")
    private Integer id;

    @ApiModelProperty("用户名（登陆）")
    private String account;

    @ApiModelProperty("用户昵称")
    private String nickName;

    @ApiModelProperty("用户邮箱")
    private String email;

    @ApiModelProperty("角色 ID")
    private Integer roleId;
}
