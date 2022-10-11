package com.n0ts.blog.service.impl;

import cn.hutool.core.bean.BeanUtil;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.n0ts.blog.exception.CustomException;
import com.n0ts.blog.model.entity.MenuGroup;
import com.n0ts.blog.mapper.MenuGroupMapper;
import com.n0ts.blog.model.dto.menu.group.AddMenuGroupDto;
import com.n0ts.blog.model.dto.menu.group.UpdateMenuGroupDto;
import com.n0ts.blog.service.IMenuGroupService;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/**
 * <p>
 * 菜单组 服务实现类
 * </p>
 *
 * @author N0ts
 * @since 2022-10-11
 */
@Service
@RequiredArgsConstructor
public class MenuGroupServiceImpl extends ServiceImpl<MenuGroupMapper, MenuGroup> implements IMenuGroupService {
    private final MenuGroupMapper menuGroupMapper;

    /**
     * 检查菜单组操作数据是否合格
     *
     * @param name 菜单组名称
     * @param mark 菜单组标识
     * @param id   菜单组id
     */
    private void checkMenuGroup(String name, String mark, Integer id) {
        LambdaQueryWrapper<MenuGroup> wrapper = new LambdaQueryWrapper<MenuGroup>()
                .and(a -> {
                    a.eq(MenuGroup::getName, name);
                    a.or();
                    a.eq(MenuGroup::getMark, mark);
                });
        if (id != null) {
            wrapper.ne(MenuGroup::getId, id);
        }
        MenuGroup menuGroup = menuGroupMapper.selectOne(wrapper);
        if (menuGroup != null) {
            if (menuGroup.getName().equals(name)) {
                throw new CustomException("菜单组名字已存在");
            }
            throw new CustomException("菜单组标识已存在");
        }
    }

    @Override
    public void addMenuGroup(AddMenuGroupDto addMenuGroupDto) {
        // 菜单组名字或菜单组标识相同则抛出异常
        checkMenuGroup(addMenuGroupDto.getName(), addMenuGroupDto.getMark(), null);
        menuGroupMapper.insert(BeanUtil.copyProperties(addMenuGroupDto, MenuGroup.class));
    }

    @Override
    public void updateMenuGroup(UpdateMenuGroupDto updateMenuGroupDto) {
        // 菜单组名字或菜单组标识相同则抛出异常
        checkMenuGroup(updateMenuGroupDto.getName(), updateMenuGroupDto.getMark(), updateMenuGroupDto.getId());
        menuGroupMapper.updateById(BeanUtil.copyProperties(updateMenuGroupDto, MenuGroup.class));
    }
}
