package com.n0ts.blog.config;

import com.p6spy.engine.spy.appender.MessageFormattingStrategy;

import java.text.SimpleDateFormat;

public class P6spyConfig implements MessageFormattingStrategy {
    private final SimpleDateFormat format = new SimpleDateFormat("yyyy-MM-dd HH:mm:ss:SSS");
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
        //return "============================\nSQL 耗时：" + elapsed + "毫秒，连接信息：" + url + "，最终执行 SQL：" + FormatPurple(new MysqlFormatter().format(sql)) + "\n============================";
        return "============================\nSQL 耗时：" + elapsed + "毫秒，最终执行 SQL：" + FormatPurple(new MysqlFormatter().format(sql)) + "\n============================";
    }
}