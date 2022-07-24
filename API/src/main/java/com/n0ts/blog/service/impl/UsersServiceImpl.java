package com.n0ts.blog.service.impl;

import cn.hutool.core.util.ObjectUtil;
import cn.hutool.core.util.StrUtil;
import com.n0ts.blog.exception.CustomException;
import com.n0ts.blog.model.dto.user.LoginDto;
import com.n0ts.blog.model.entity.Users;
import com.n0ts.blog.mapper.UsersMapper;
import com.n0ts.blog.service.IUsersService;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import lombok.RequiredArgsConstructor;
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
@RequiredArgsConstructor
public class UsersServiceImpl extends ServiceImpl<UsersMapper, Users> implements IUsersService {
    private final UsersMapper usersMapper;

    @Override
    public void login(LoginDto loginDto) {
        if (StrUtil.isBlank(loginDto.getAccount()) && StrUtil.isBlank(loginDto.getEmail())) {
            throw new CustomException("请填写账号或邮箱");
        }

        if (ObjectUtil.isNull(usersMapper.login(loginDto))) {
            throw new CustomException("账号或密码错误，请重试");
        }
    }
}
