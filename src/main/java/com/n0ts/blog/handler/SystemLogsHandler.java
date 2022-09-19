package com.n0ts.blog.handler;

import cn.hutool.core.util.ObjectUtil;
import com.n0ts.blog.utils.UserContextHolder;
import com.n0ts.blog.wrapper.RequestWrapper;
import io.swagger.annotations.Api;
import io.swagger.annotations.ApiOperation;
import lombok.RequiredArgsConstructor;
import org.springframework.core.annotation.AnnotationUtils;
import org.springframework.stereotype.Component;
import org.springframework.web.method.HandlerMethod;
import org.springframework.web.servlet.HandlerInterceptor;

import javax.servlet.ServletRequest;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.Objects;

/**
 * 系统日志
 *
 * @author N0ts
 * @date 2022/09/19 16:44
 **/
@Component
public class SystemLogsHandler implements HandlerInterceptor {

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) throws Exception {
        String method = request.getMethod();
        //if (method.equals("GET")) return true;
        HandlerMethod handlerMethod = (HandlerMethod) handler;
        // 获取目标类上的注解
        Api annotationInClass = AnnotationUtils.findAnnotation(handlerMethod.getBeanType(), Api.class);
        // 获取目标方法上的注解
        ApiOperation annotationInMethod = AnnotationUtils.findAnnotation(handlerMethod.getMethod(), ApiOperation.class);
        if (annotationInClass == null || annotationInMethod == null) return true;
        Integer userId = UserContextHolder.getId();
        String uri = request.getRequestURI();
        String bodyString = new RequestWrapper(request).getBodyString(request);

        return true;
    }
}
