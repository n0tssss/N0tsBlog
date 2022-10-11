package com.n0ts.blog.service;

import com.n0ts.blog.model.entity.MenuGroup;
import com.baomidou.mybatisplus.extension.service.IService;
import com.n0ts.blog.model.dto.menu.group.AddMenuGroupDto;
import com.n0ts.blog.model.dto.menu.group.UpdateMenuGroupDto;

/**
 * <p>
 * 菜单组 服务类
 * </p>
 *
 * @author N0ts
 * @since 2022-10-11
 */
public interface IMenuGroupService extends IService<MenuGroup> {

    void addMenuGroup(AddMenuGroupDto addMenuGroupDto);

    void updateMenuGroup(UpdateMenuGroupDto updateMenuGroupDto);
}
