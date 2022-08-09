package com.n0ts.blog.service.impl;

import cn.hutool.core.bean.BeanUtil;
import cn.hutool.core.util.ObjectUtil;
import cn.hutool.core.util.StrUtil;
import cn.hutool.crypto.SecureUtil;
import com.n0ts.blog.exception.CustomException;
import com.n0ts.blog.model.bo.TokenBo;
import com.n0ts.blog.model.dto.user.LoginDto;
import com.n0ts.blog.model.entity.Users;
import com.n0ts.blog.mapper.UsersMapper;
import com.n0ts.blog.service.IUsersService;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.n0ts.blog.utils.TokenUtil;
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
    private final TokenUtil tokenUtil;

    @Override
    public String login(LoginDto loginDto) {
        if (StrUtil.isBlank(loginDto.getAccount()) && StrUtil.isBlank(loginDto.getEmail())) {
            throw new CustomException("请填写账号或邮箱");
        }

        loginDto.setPassword(SecureUtil.md5(loginDto.getPassword()));
        Users users = usersMapper.login(loginDto);
        if (ObjectUtil.isNull(users)) {
            throw new CustomException("账号或密码错误，请重试");
        }

        return tokenUtil.create(BeanUtil.copyProperties(users, TokenBo.class));
    }
}
