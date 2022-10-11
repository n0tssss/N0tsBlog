package com.n0ts.blog.utils;

import com.baomidou.mybatisplus.annotation.FieldFill;
import com.baomidou.mybatisplus.generator.FastAutoGenerator;
import com.baomidou.mybatisplus.generator.config.OutputFile;
import com.baomidou.mybatisplus.generator.engine.FreemarkerTemplateEngine;
import com.baomidou.mybatisplus.generator.fill.Column;

import java.util.Collections;

/**
 * Mybatis-plus 实体生成
 */
public class EnityGeneratorUtil {
    /**
     * 需要生成的表名
     */
    private static final String tableName = "menu_group\n" +
            "menus";

    private static void generator() {
        FastAutoGenerator.create(System.getenv("LEGACY_DB_URL"), System.getenv("LEGACY_DB_USER"), System.getenv("LEGACY_DB_PASSWORD"))
                // 全局配置
                .globalConfig(builder -> {
                    builder.author("N0ts") // 设置作者
                            .enableSwagger() // 开启 swagger 模式
                            .outputDir("./src/main/java"); // 指定输出目录
                })
                // 包设置
                .packageConfig(builder -> {
                    builder.parent("com.n0ts.blog.generator") // 设置父包名
                            .pathInfo(Collections.singletonMap(OutputFile.xml, "./src/main/resources/generator")); // 设置mapperXml
                })
                .strategyConfig(builder -> {
                    builder
                            // 设置需要生成的表名
                            .addInclude(tableName.split("\n"))
                            // 实体策略配置
                            .entityBuilder()
                            // Lombok
                            .enableLombok()
                            // 创建时间默认
                            .addTableFills(new Column("create_time", FieldFill.INSERT))
                            .addTableFills(new Column("update_time", FieldFill.UPDATE))
                            // Controller 策略配置
                            .controllerBuilder()
                            // 开启生成 @RestController 控制器
                            .enableRestStyle();
                })
                .templateEngine(new FreemarkerTemplateEngine()) // 使用Freemarker引擎模板，默认的是Velocity引擎模板
                .execute();
    }

    public static void main(String[] args) {
        generator();
    }
}
