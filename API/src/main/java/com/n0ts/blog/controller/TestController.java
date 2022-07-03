package com.n0ts.blog.controller;

import com.n0ts.blog.mapper.UsersMapper;
import com.n0ts.blog.model.ResponseResult;
import com.n0ts.blog.service.IUsersService;
import com.n0ts.blog.utils.RedisUtil;
import io.swagger.annotations.Api;
import io.swagger.annotations.ApiOperation;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Api(tags = "测试")
@RequiredArgsConstructor
public class TestController {
    private final RedisUtil redisUtil;
    private final UsersMapper usersMapper;

    @GetMapping("redis")
    @ApiOperation("Redis 测试")
    public ResponseResult redis(String testValue) {
        redisUtil.set("redis-test", testValue, 1L);
        return ResponseResult.OK(redisUtil.get("redis-test"));
    }

    @GetMapping("user")
    @ApiOperation("获取用户表")
    public ResponseResult getUser() {
        return ResponseResult.OK(usersMapper.selectList(null));
    }
}
