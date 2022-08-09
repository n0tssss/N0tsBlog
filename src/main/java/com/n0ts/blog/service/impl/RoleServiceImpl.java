package com.n0ts.blog.service.impl;

import com.n0ts.blog.model.entity.Role;
import com.n0ts.blog.mapper.RoleMapper;
import com.n0ts.blog.service.IRoleService;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import org.springframework.stereotype.Service;

/**
 * <p>
 * 角色表 服务实现类
 * </p>
 *
 * @author N0ts
 * @since 2022-07-03
 */
@Service
public class RoleServiceImpl extends ServiceImpl<RoleMapper, Role> implements IRoleService {

}
