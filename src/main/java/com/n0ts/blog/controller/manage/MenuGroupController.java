package com.n0ts.blog.controller.manage;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.n0ts.blog.model.entity.Menus;
import com.n0ts.blog.model.ResponseResult;
import com.n0ts.blog.model.dto.menu.group.AddMenuGroupDto;
import com.n0ts.blog.model.dto.menu.group.UpdateMenuGroupDto;
import com.n0ts.blog.service.IMenuGroupService;
import com.n0ts.blog.service.IMenusService;
import io.swagger.annotations.Api;
import io.swagger.annotations.ApiOperation;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import javax.validation.Valid;

/**
 * <p>
 * 菜单组 前端控制器
 * </p>
 *
 * @author N0ts
 * @since 2022-10-11
 */
@RestController
@Api(tags = "菜单组")
@RequestMapping("/api/manage/menu/group")
@RequiredArgsConstructor
public class MenuGroupController {
    private final IMenuGroupService menuGroupService;
    private final IMenusService menusService;

    @PostMapping
    @ApiOperation("添加菜单组")
    public ResponseResult addMenuGroup(@Valid @RequestBody AddMenuGroupDto addMenuGroupDto) {
        menuGroupService.addMenuGroup(addMenuGroupDto);
        return ResponseResult.OK();
    }

    @PutMapping
    @ApiOperation("修改菜单组")
    public ResponseResult updateMenuGroup(@Valid @RequestBody UpdateMenuGroupDto updateMenuGroupDto) {
        menuGroupService.updateMenuGroup(updateMenuGroupDto);
        return ResponseResult.OK();
    }

    @DeleteMapping("/{id}")
    @ApiOperation("删除菜单组")
    public ResponseResult deleteMenuGroup(@PathVariable Integer id) {
        menuGroupService.removeById(id);
        menusService.remove(new LambdaQueryWrapper<Menus>().eq(Menus::getParentId, id));
        return ResponseResult.OK();
    }

    @GetMapping
    @ApiOperation("获取菜单组列表")
    public ResponseResult getMenuGroupList() {
        return ResponseResult.OK(menuGroupService.list());
    }
}
