package com.n0ts.blog.service;

import com.n0ts.blog.model.entity.Menus;
import com.baomidou.mybatisplus.extension.service.IService;
import com.n0ts.blog.model.dto.menu.AddMenuDto;
import com.n0ts.blog.model.dto.menu.UpdateMenuDto;
import com.n0ts.blog.model.vo.menus.MenusListVo;

import java.util.List;

/**
 * <p>
 * 菜单 服务类
 * </p>
 *
 * @author N0ts
 * @since 2022-10-11
 */
public interface IMenusService extends IService<Menus> {

    void addMenu(AddMenuDto addMenuDto);

    void updateMenu(UpdateMenuDto updateMenuDto);

    List<MenusListVo> getMenuList();

    List<MenusListVo> getMenuListByGroupId(Integer groupId);

    void deleteMenusById(Integer id);
}
