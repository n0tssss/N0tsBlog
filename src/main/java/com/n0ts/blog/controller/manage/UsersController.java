package com.n0ts.blog.controller.manage;

import com.n0ts.blog.annotation.CloseAuthentication;
import com.n0ts.blog.annotation.OpenLog;
import com.n0ts.blog.model.ResponseResult;
import com.n0ts.blog.model.dto.user.ForgetDto;
import com.n0ts.blog.model.dto.user.GetCodeDto;
import com.n0ts.blog.model.dto.user.LoginDto;
import com.n0ts.blog.model.dto.user.RegisterDto;
import com.n0ts.blog.service.IUsersService;
import io.swagger.annotations.Api;
import io.swagger.annotations.ApiOperation;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import org.springframework.stereotype.Controller;

import javax.validation.Valid;

/**
 * <p>
 * 用户 前端控制器
 * </p>
 *
 * @author N0ts
 * @since 2022-07-03
 */
@RestController
@Api(tags = "用户")
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UsersController {
    private final IUsersService iUsersService;

    @PostMapping("login")
    @ApiOperation("登陆")
    @CloseAuthentication
    public ResponseResult login(@Valid @RequestBody LoginDto loginDto) {
        return ResponseResult.OK(iUsersService.login(loginDto));
    }

    @GetMapping("code")
    @ApiOperation("获取验证码")
    @CloseAuthentication
    public ResponseResult getCode(@Valid GetCodeDto getCodeDto) {
        iUsersService.getCode(getCodeDto);
        return ResponseResult.OK();
    }

    @PostMapping("register")
    @ApiOperation("注册")
    @CloseAuthentication
    public ResponseResult register(@Valid @RequestBody RegisterDto registerDto) {
        iUsersService.checkRegister();
        iUsersService.register(registerDto);
        return ResponseResult.OK();
    }

    @PostMapping("forget")
    @ApiOperation("找回密码")
    @CloseAuthentication
    @OpenLog
    public ResponseResult forgetPassword(@Valid @RequestBody ForgetDto forgetDto) {
        iUsersService.forget(forgetDto);
        return ResponseResult.OK();
    }
}
