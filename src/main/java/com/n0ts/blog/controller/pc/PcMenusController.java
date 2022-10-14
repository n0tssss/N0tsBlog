package com.n0ts.blog.controller.pc;

import com.n0ts.blog.annotation.CloseAuthentication;
import com.n0ts.blog.model.ResponseResult;
import com.n0ts.blog.model.dto.menu.AddMenuDto;
import com.n0ts.blog.model.dto.menu.UpdateMenuDto;
import com.n0ts.blog.service.IMenusService;
import io.swagger.annotations.Api;
import io.swagger.annotations.ApiOperation;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import javax.validation.Valid;

/**
 * <p>
 * 菜单 前端控制器
 * </p>
 *
 * @author N0ts
 * @since 2022-10-11
 */
@RestController
@Api(tags = "菜单")
@RequestMapping("/api/pc/menus")
@RequiredArgsConstructor
public class PcMenusController {
    private final IMenusService menusService;

    @GetMapping("{groupId}")
    @ApiOperation("获取菜单列表")
    @CloseAuthentication
    public ResponseResult getMenuList(@PathVariable Integer groupId) {
        return ResponseResult.OK(menusService.getMenuListByGroupId(groupId));
    }
}
