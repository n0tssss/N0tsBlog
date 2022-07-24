package com.n0ts.blog.controller;

import com.n0ts.blog.annotation.CloseAuthentication;
import com.n0ts.blog.model.ResponseResult;
import com.n0ts.blog.model.dto.user.LoginDto;
import com.n0ts.blog.service.IUsersService;
import io.swagger.annotations.Api;
import io.swagger.annotations.ApiOperation;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.RestController;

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
        iUsersService.login(loginDto);
        return ResponseResult.OK();
    }
}
