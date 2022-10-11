package com.n0ts.blog.config;

import org.jetbrains.annotations.NotNull;
import org.springframework.beans.BeansException;
import org.springframework.context.ApplicationContextAware;
import org.springframework.stereotype.Component;

/**
 * 应用上下文
 *
 * @author N0ts
 * @date 2022/10/11 10:07
 **/
@Component
public class ApplicationContext implements ApplicationContextAware {
    private static org.springframework.context.ApplicationContext applicationContext;

    @Override
    public void setApplicationContext(@NotNull org.springframework.context.ApplicationContext applicationContext) throws BeansException {
        ApplicationContext.applicationContext = applicationContext;
    }

    public static <T> T getBean(Class<T> clazz) {
        return applicationContext.getBean(clazz);
    }
}
