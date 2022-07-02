package com.n0ts.blog.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

/**
 * 项目启动成功
 */
@Component
public class StartSuccess implements CommandLineRunner {
    @Value("${server.port}")
    private String port;

    @Override
    public void run(String... args) throws Exception {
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
}
