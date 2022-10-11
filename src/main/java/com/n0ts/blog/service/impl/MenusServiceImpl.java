package com.n0ts.blog.service.impl;

import com.n0ts.blog.model.Menus;
import com.n0ts.blog.mapper.MenusMapper;
import com.n0ts.blog.service.IMenusService;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import org.springframework.stereotype.Service;

/**
 * <p>
 * 菜单 服务实现类
 * </p>
 *
 * @author N0ts
 * @since 2022-10-11
 */
@Service
public class MenusServiceImpl extends ServiceImpl<MenusMapper, Menus> implements IMenusService {

}
