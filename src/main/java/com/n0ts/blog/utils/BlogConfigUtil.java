package com.n0ts.blog.utils;

import com.n0ts.blog.model.entity.Configures;

import java.util.HashMap;
import java.util.Map;

/**
 * 网站配置获取
 *
 * @author N0ts
 * @date 2022/09/08 09:20
 **/
public class BlogConfigUtil {
    private static Map<String, Configures> configuresList;

    public static Configures get(String key) {
        return configuresList.get(key);
    }

    public static void set(Map<String, Configures> configuresList) {
        BlogConfigUtil.configuresList = configuresList;
    }
}
