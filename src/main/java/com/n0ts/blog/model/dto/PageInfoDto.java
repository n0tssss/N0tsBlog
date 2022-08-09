package com.n0ts.blog.model.dto;


import com.baomidou.mybatisplus.core.metadata.IPage;
import com.n0ts.blog.Interface.IPageInfo;
import io.swagger.annotations.ApiModelProperty;

import javax.validation.constraints.NotNull;

public class PageInfoDto implements IPageInfo {
    @ApiModelProperty(value = "页数", example = "1", required = true)
    @NotNull(message = "页数不能为空")
    private int pageIndex = 1;

    @ApiModelProperty(value = "一页多少个", example = "30", required = true)
    @NotNull(message = "一页到底要多少个？")
    private int pageSize = DEFAULT_SIZE;

    @Override
    public int getPageSize() {
        return pageSize;
    }

    @Override
    public int getPageIndex() {
        return pageIndex;
    }

    @Override
    public void setPageSize(int pageSize) {
        if (pageSize > 0 && pageSize < MAX_SIZE) {
            this.pageSize = pageSize;
        }
    }

    @Override
    public void setPageIndex(int pageIndex) {
        if (pageIndex > 0) {
            this.pageIndex = pageIndex;
        }
    }
}
