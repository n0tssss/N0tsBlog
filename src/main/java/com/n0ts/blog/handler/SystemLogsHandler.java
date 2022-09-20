package com.n0ts.blog.handler;

import cn.hutool.core.util.ObjectUtil;
import com.n0ts.blog.annotation.CloseAuthentication;
import com.n0ts.blog.annotation.OpenLog;
import com.n0ts.blog.mapper.LogsMapper;
import com.n0ts.blog.model.entity.Logs;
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
@RequiredArgsConstructor
public class SystemLogsHandler implements HandlerInterceptor {
    private final LogsMapper logsMapper;

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) throws Exception {
        if (!(handler instanceof HandlerMethod)) return true;
        if (((HandlerMethod) handler).getMethodAnnotation(OpenLog.class) == null) {
            return true;
        }

        //if (method.equals("GET")) return true;
        HandlerMethod handlerMethod = (HandlerMethod) handler;
        // 获取目标类上的注解
        Api annotationInClass = AnnotationUtils.findAnnotation(handlerMethod.getBeanType(), Api.class);
        // 获取目标方法上的注解
        ApiOperation annotationInMethod = AnnotationUtils.findAnnotation(handlerMethod.getMethod(), ApiOperation.class);
        if (annotationInClass == null || annotationInMethod == null) return true;

        Logs logs = new Logs();
        logs.setMethod(request.getMethod());
        logs.setClassName(annotationInClass.tags()[0]);
        logs.setFucntionName(annotationInMethod.value());
        logs.setUri(request.getRequestURI());
        logs.setBody(new RequestWrapper(request).getBodyString(request));
        logs.setQuery(request.getQueryString());
        logs.setUserId(UserContextHolder.getId());
        logsMapper.insert(logs);

        return true;
    }
}
