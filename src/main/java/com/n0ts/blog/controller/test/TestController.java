package com.n0ts.blog.controller.test;

import cn.hutool.core.net.Ipv4Util;
import com.n0ts.blog.annotation.CloseAuthentication;
import com.n0ts.blog.exception.CustomException;
import com.n0ts.blog.mapper.UsersMapper;
import com.n0ts.blog.model.ResponseResult;
import com.n0ts.blog.utils.RedisUtil;
import com.n0ts.blog.utils.UserContextHolder;
import io.swagger.annotations.Api;
import io.swagger.annotations.ApiOperation;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.context.request.RequestAttributes;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import javax.servlet.http.HttpServletRequest;
import java.util.Map;

@RestController
@RequestMapping("api/test")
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
    @CloseAuthentication
    public ResponseResult getUser() {
        return ResponseResult.OK(usersMapper.selectList(null));
    }

    @GetMapping("exception")
    @ApiOperation("异常")
    public ResponseResult error() {
        throw new CustomException("抛出了一个 400 异常");
    }

    @GetMapping("me")
    @ApiOperation("获取当前用户信息")
    public ResponseResult getMe() {
        return ResponseResult.OK(UserContextHolder.getInfo());
    }

    @GetMapping("ip")
    @ApiOperation("ip 信息获取")
    @CloseAuthentication
    public ResponseResult getIP(@RequestHeader Map<String, String> heads) {
        ServletRequestAttributes requestAttributes = (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
        HttpServletRequest request = requestAttributes.getRequest();
        System.out.println("request.getRemoteHost() = " + request.getRemoteHost());
        return ResponseResult.OK(heads.get("user-agent"));
    }
}
