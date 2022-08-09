package com.n0ts.blog.model;

import com.baomidou.mybatisplus.core.metadata.IPage;
import io.swagger.annotations.ApiModelProperty;
import lombok.Data;

import java.util.List;

/**
 * 前端分页响应体
 */
@Data
public class ResponsePages {
    @ApiModelProperty("当前页码")
    private int pageIndex;

    @ApiModelProperty("显示的数据")
    private int pageSize;

    @ApiModelProperty("总条数")
    private int totalSize;

    @ApiModelProperty("总页数")
    private int totalPage;

    @ApiModelProperty("具体的数据")
    private List<?> rows;

    public static ResponsePages createResponsePages(IPage<?> page) {
        ResponsePages responsePages = new ResponsePages();
        responsePages.setRows(page.getRecords());
        responsePages.setTotalSize((int) page.getTotal());
        responsePages.setTotalPage((int) page.getPages());
        responsePages.setPageIndex((int) page.getCurrent());
        responsePages.setPageSize((int) page.getSize());
        return responsePages;
    }
}
