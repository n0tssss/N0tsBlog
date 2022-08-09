package com.n0ts.blog.service;

import com.n0ts.blog.model.dto.user.ForgetDto;
import com.n0ts.blog.model.dto.user.GetCodeDto;
import com.n0ts.blog.model.dto.user.LoginDto;
import com.n0ts.blog.model.dto.user.RegisterDto;
import com.n0ts.blog.model.entity.Users;
import com.baomidou.mybatisplus.extension.service.IService;

/**
 * <p>
 * 用户 服务类
 * </p>
 *
 * @author N0ts
 * @since 2022-07-03
 */
public interface IUsersService extends IService<Users> {
    String login(LoginDto loginDto);

    void getCode(GetCodeDto getCodeDto);

    void checkRegister();

    void register(RegisterDto registerDto);

    void forget(ForgetDto forgetDto);
}
