package com.n0ts.blog.service.impl;

import cn.hutool.core.bean.BeanUtil;
import cn.hutool.core.util.StrUtil;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.n0ts.blog.exception.CustomException;
import com.n0ts.blog.mapper.MenuGroupMapper;
import com.n0ts.blog.model.entity.MenuGroup;
import com.n0ts.blog.model.entity.Menus;
import com.n0ts.blog.mapper.MenusMapper;
import com.n0ts.blog.model.dto.menu.AddMenuDto;
import com.n0ts.blog.model.dto.menu.UpdateMenuDto;
import com.n0ts.blog.model.vo.menus.MenusListVo;
import com.n0ts.blog.service.IMenusService;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

/**
 * <p>
 * 菜单 服务实现类
 * </p>
 *
 * @author N0ts
 * @since 2022-10-11
 */
@Service
@RequiredArgsConstructor
public class MenusServiceImpl extends ServiceImpl<MenusMapper, Menus> implements IMenusService {
    private final MenusMapper menusMapper;
    private final MenuGroupMapper menuGroupMapper;

    /**
     * 检查菜单名称是否合格
     *
     * @param name 菜单名称
     */
    private void checkMenuName(String name, Integer id) {
        LambdaQueryWrapper<Menus> wrapper = new LambdaQueryWrapper<Menus>()
                .eq(Menus::getName, name);
        if (id != null) {
            wrapper.ne(Menus::getId, id);
        }
        Menus menus = menusMapper.selectOne(wrapper);
        if (menus != null) {
            throw new CustomException("菜单组名字已存在");
        }
    }

    /**
     * 递归获取子菜单
     *
     * @param menusListVos 菜单列表
     * @param i            父菜单 id
     * @return 子菜单列表
     */
    private List<MenusListVo> getMenusListVoList(List<MenusListVo> menusListVos, int i) {
        List<MenusListVo> menusListVoList = new ArrayList<>();
        for (MenusListVo menusListVo : menusListVos) {
            if (menusListVo.getParentId() == i) {
                menusListVo.setChildren(getMenusListVoList(menusListVos, menusListVo.getId()));
                menusListVoList.add(menusListVo);
            }
        }
        return menusListVoList;
    }

    @Override
    public void addMenu(AddMenuDto addMenuDto) {
        checkMenuName(addMenuDto.getName(), null);
        // 如果是一级菜单就检查菜单组是否存在
        if (addMenuDto.getParentId() != 0 && menuGroupMapper
                .exists(new LambdaQueryWrapper<MenuGroup>()
                        .eq(MenuGroup::getId, addMenuDto.getGroupId()))) {
            throw new CustomException("菜单组不存在");
        } else {
            addMenuDto.setGroupId(0);
        }
        menusMapper.insert(BeanUtil.copyProperties(addMenuDto, Menus.class));
    }

    @Override
    public void updateMenu(UpdateMenuDto updateMenuDto) {
        checkMenuName(updateMenuDto.getName(), updateMenuDto.getId());
        menusMapper.updateById(BeanUtil.copyProperties(updateMenuDto, Menus.class));
    }

    @Override
    public List<MenusListVo> getMenuListByGroupId(String mark) {
        // 菜单组是否存在
        MenuGroup menuGroup = menuGroupMapper.selectOne(new LambdaQueryWrapper<MenuGroup>().eq(MenuGroup::getMark, mark));
        if (menuGroup == null) {
            throw new CustomException("菜单组不存在");
        }

        // 获取全部菜单并递归数据
        List<Menus> menus = menusMapper.selectList(null);
        List<MenusListVo> menusListVoList = getMenusListVoList(BeanUtil.copyToList(menus, MenusListVo.class), 0);

        // 获取菜单组下的菜单
        List<MenusListVo> menusListVos = new ArrayList<>();
        for (MenusListVo menusListVo : menusListVoList) {
            if (Objects.equals(menusListVo.getGroupId(), menuGroup.getId())) {
                menusListVos.add(menusListVo);
            }
        }
        return menusListVos;
    }

    @Override
    public void deleteMenusById(Integer id) {
        deleteMenu(id);
    }

    private void deleteMenu(Integer id) {
        menusMapper.deleteById(id);
        LambdaQueryWrapper<Menus> wrapper = new LambdaQueryWrapper<Menus>()
                .eq(Menus::getParentId, id);
        List<Menus> menus = menusMapper.selectList(wrapper);
        for (Menus menu : menus) {
            deleteMenu(menu.getId());
        }
    }
}
