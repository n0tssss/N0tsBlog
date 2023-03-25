package com.n0ts.blog.controller.pc;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.n0ts.blog.annotation.CloseAuthentication;
import com.n0ts.blog.model.ResponseResult;
import com.n0ts.blog.model.entity.Links;
import com.n0ts.blog.model.vo.links.GetLinksVo;
import com.n0ts.blog.service.ILinksService;
import io.swagger.annotations.Api;
import io.swagger.annotations.ApiOperation;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * <p>
 * 链接 前端控制器
 * </p>
 *
 * @author N0ts
 * @since 2022-07-03
 */
@RestController
@Api(tags = "链接")
@RequestMapping("/api/pc/links")
@RequiredArgsConstructor
public class PcLinksController {
    private final ILinksService linksService;

    @GetMapping
    @ApiOperation(value = "获取文章列表", response = GetLinksVo.class)
    @CloseAuthentication
    public ResponseResult getList() {
        return ResponseResult.OK(linksService.list(new LambdaQueryWrapper<Links>().eq(Links::getVisible, false)));
    }
}
