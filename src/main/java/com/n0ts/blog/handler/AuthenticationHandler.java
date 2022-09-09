package com.n0ts.blog.handler;

import cn.hutool.core.util.StrUtil;
import com.alibaba.fastjson.JSON;
import com.n0ts.blog.annotation.AdminAuthentication;
import com.n0ts.blog.annotation.CloseAuthentication;
import com.n0ts.blog.annotation.MasterAuthentication;
import com.n0ts.blog.enums.ResponseStatusEnum;
import com.n0ts.blog.exception.CustomException;
import com.n0ts.blog.model.bo.TokenBo;
import com.n0ts.blog.utils.RedisUtil;
import com.n0ts.blog.utils.UserContextHolder;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.web.method.HandlerMethod;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.ModelAndView;

import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;

/**
 * 身份验证
 */
@Component
@RequiredArgsConstructor
public class AuthenticationHandler implements HandlerInterceptor {
    private final RedisUtil redisUtil;

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) throws Exception {
        String token = request.getHeader("token");

        // 是否不需要验证 token
        if (!(handler instanceof HandlerMethod)) return true;
        if (((HandlerMethod) handler).getMethodAnnotation(CloseAuthentication.class) != null) {
            // 传入 token 则查询信息存储
            if (StrUtil.isNotBlank(token)) {
                TokenBo tokenBo = redisExistTokenGetTokenBo(token);
                UserContextHolder.set(tokenBo);
            }
            return true;
        }

        // 是否传入 token
        if (StrUtil.isBlank(token)) {
            throw new CustomException("登陆一下先？");
        }

        // Redis 是否存在 token
        TokenBo tokenBo = redisExistTokenGetTokenBo(token);

        // 是否为站长
        if (((HandlerMethod) handler).getMethodAnnotation(MasterAuthentication.class) != null &&
                tokenBo.getRoleId() != 1) {
            throw new CustomException(ResponseStatusEnum.UNAUTHORIZED);
        }
        // 是否为管理员
        if (((HandlerMethod) handler).getMethodAnnotation(AdminAuthentication.class) != null &&
                tokenBo.getRoleId() != 1 &&
                tokenBo.getRoleId() != 2) {
            throw new CustomException(ResponseStatusEnum.UNAUTHORIZED);
        }

        // 设置信息
        UserContextHolder.set(tokenBo);

        return true;
    }

    private TokenBo redisExistTokenGetTokenBo(String token) {
        String tokenResult = redisUtil.get("token-" + token);
        if (StrUtil.isBlank(tokenResult)) {
            throw new CustomException("身份已过期，重新登录一下吧~");
        }

        TokenBo tokenBo = JSON.parseObject(tokenResult, TokenBo.class);
        return tokenBo;
    }

    @Override
    public void postHandle(HttpServletRequest request, HttpServletResponse response, Object handler,
                           ModelAndView modelAndView) throws Exception {
        HandlerInterceptor.super.postHandle(request, response, handler, modelAndView);
    }
}
