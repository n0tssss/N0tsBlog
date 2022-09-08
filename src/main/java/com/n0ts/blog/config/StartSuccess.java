package com.n0ts.blog.config;

import com.n0ts.blog.mapper.ConfiguresMapper;
import com.n0ts.blog.model.entity.Configures;
import com.n0ts.blog.utils.BlogConfigUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * 项目启动成功
 */
@Component
@RequiredArgsConstructor
public class StartSuccess implements CommandLineRunner {
    @Value("${server.port}")
    private String port;

    private final ConfiguresMapper configuresMapper;

    @Override
    public void run(String... args) throws Exception {
        startLog();
        getBlogConfig();
    }

    /**
     * 项目初始化打印
     */
    private void startLog() {
        System.out.printf("             ,----------------,              ,---------,\n" +
                "        ,-----------------------,          ,\"        ,\"|\n" +
                "      ,\"                      ,\"|        ,\"        ,\"  |\n" +
                "     +-----------------------+  |      ,\"        ,\"    |\n" +
                "     |  .-----------------.  |  |     +---------+      |\n" +
                "     |  |                 |  |  |     | -==----'|      |\n" +
                "     |  |  项目启动完毕.    |  |  |     |         |      |\n" +
                "     |  |  应该大概没有Bug  |  |  |/----|`---=    |      |\n" +
                "     |  |  C:\\>_         |  |  |   ,/|==== ooo |      ;\n" +
                "     |  |                 |  |  |  // |(((( [33]|    ,\" \n" +
                "     |  `-----------------'  |,\" .;'| |((((     |  ,\"   \n" +
                "     +-----------------------+  ;;  | |         |,\"     \n" +
                "        /_)______________(_/  //'   | +---------+       \n" +
                "   ___________________________/___  `,                  \n" +
                "  /  oooooooooooooooo  .o.  oooo /,   \\,\"-----------    \n" +
                " / ==ooooooooooooooo==.o.  ooo= //   ,`\\--{)B     ,\"    \n" +
                "/_==__==========__==_ooo__ooo=_/'   /___________,\"      \n" +
                "`-----------------------------' 访问地址：http://localhost:%s/doc.html\n", port);
    }

    /**
     * 获取网站配置到缓存
     */
    private void getBlogConfig() {
        BlogConfigUtil.set(configuresMapper.selectList(null).stream().collect(Collectors.toMap(Configures::getName, i -> i)));
    }
}
