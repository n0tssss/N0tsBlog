package com.n0ts.blog.config;

import com.p6spy.engine.spy.appender.MessageFormattingStrategy;

import java.text.SimpleDateFormat;
import java.util.Date;

public class P6spyConfig implements MessageFormattingStrategy {
    private final SimpleDateFormat format = new SimpleDateFormat("yyyy-MM-dd HH:mm:ss");
    public static final String ANSI_RESET = "\u001B[0m";
    public static final String ANSI_RED = "\u001B[31m";
    public static final String ANSI_PURPLE = "\033[1;95m";

    public static String FormatRed(String str) {
        return ANSI_RED + str + ANSI_RESET;
    }

    public static String FormatPurple(String str) {
        return ANSI_PURPLE + str + ANSI_RESET;
    }

    @Override
    public String formatMessage(int connectionId, String now, long elapsed, String category, String prepared,
                                String sql, String url) {
        return "============================\n" + format.format(new Date()) + "时运行了一条 SQL 耗时：" + elapsed + "毫秒" + FormatPurple(new MysqlFormatter().format(sql)) + "\n============================";
    }
}
