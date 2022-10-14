package com.n0ts.blog.controller.manage;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.n0ts.blog.model.entity.Menus;
import com.n0ts.blog.model.ResponseResult;
import com.n0ts.blog.model.dto.menu.AddMenuDto;
import com.n0ts.blog.model.dto.menu.UpdateMenuDto;
import com.n0ts.blog.service.IMenusService;
import io.swagger.annotations.Api;
import io.swagger.annotations.ApiImplicitParam;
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
@RequestMapping("/api/manage/menus")
@RequiredArgsConstructor
public class MenusController {
    private final IMenusService menusService;

    @PostMapping
    @ApiOperation("添加菜单")
    public ResponseResult addMenu(@Valid @RequestBody AddMenuDto addMenuDto) {
        menusService.addMenu(addMenuDto);
        return ResponseResult.OK();
    }

    @PutMapping
    @ApiOperation("修改菜单")
    public ResponseResult updateMenu(@Valid @RequestBody UpdateMenuDto updateMenuDto) {
        menusService.updateMenu(updateMenuDto);
        return ResponseResult.OK();
    }

    @DeleteMapping
    @ApiOperation("删除菜单")
    public ResponseResult deleteMenu(@RequestParam Integer id) {
        menusService.deleteMenusById(id);
        return ResponseResult.OK();
    }

    @GetMapping("{mark}")
    @ApiOperation("获取菜单列表")
    @ApiImplicitParam(name = "mark", value = "菜单组标识", required = true, dataType = "String", paramType = "path", example = "header")
    public ResponseResult getMenuList(@PathVariable String mark) {
        return ResponseResult.OK(menusService.getMenuListByGroupId(mark));
    }
}
