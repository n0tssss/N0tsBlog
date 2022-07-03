package com.n0ts.blog.service.impl;

import com.n0ts.blog.model.entity.Users;
import com.n0ts.blog.mapper.UsersMapper;
import com.n0ts.blog.service.IUsersService;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import org.springframework.stereotype.Service;

/**
 * <p>
 * 用户 服务实现类
 * </p>
 *
 * @author N0ts
 * @since 2022-07-03
 */
@Service
public class UsersServiceImpl extends ServiceImpl<UsersMapper, Users> implements IUsersService {

}
