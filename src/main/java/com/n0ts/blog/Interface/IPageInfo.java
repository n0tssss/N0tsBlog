package com.n0ts.blog.Interface;

import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;

public interface IPageInfo {
    /**
     * 最大数量
     */
    int MAX_SIZE = 1000;

    /**
     * 默认数量
     */
    int DEFAULT_SIZE = 30;

    int getPageSize();
    int getPageIndex();

    void setPageSize(int pageSize);
    void setPageIndex(int pageIndex);

    default <T> IPage<T> createPage(Class<? extends T> clazz) {
        return new Page<T>(getPageIndex(), getPageSize());
    }
    default <T> IPage<T> createPage() {
        return new Page<T>(getPageIndex(), getPageSize());
    }
}
