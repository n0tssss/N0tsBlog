package com.n0ts.blog.enums;

import lombok.AllArgsConstructor;
import lombok.NoArgsConstructor;

@AllArgsConstructor
@NoArgsConstructor
public enum RolesEnum {
    MASTER(1, "站长"),
    ADMIN(2, "管理员"),
    AUTHOR(3, "笔者"),
    TOURIST(4, "游客");
    private Integer id;
    private String name;

    public Integer getId() {
        return id;
    }

    public String getName() {
        return name;
    }
}
