package com.n0ts.blog.service.impl;

import cn.hutool.core.bean.BeanUtil;
import cn.hutool.core.util.ObjectUtil;
import cn.hutool.core.util.RandomUtil;
import cn.hutool.core.util.StrUtil;
import cn.hutool.crypto.SecureUtil;
import cn.hutool.extra.mail.MailUtil;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.n0ts.blog.enums.EmailCodeEnum;
import com.n0ts.blog.enums.RolesEnum;
import com.n0ts.blog.exception.CustomException;
import com.n0ts.blog.mapper.ConfiguresMapper;
import com.n0ts.blog.model.bo.TokenBo;
import com.n0ts.blog.model.dto.user.ForgetDto;
import com.n0ts.blog.model.dto.user.GetCodeDto;
import com.n0ts.blog.model.dto.user.LoginDto;
import com.n0ts.blog.model.dto.user.RegisterDto;
import com.n0ts.blog.model.entity.Configures;
import com.n0ts.blog.model.entity.Users;
import com.n0ts.blog.mapper.UsersMapper;
import com.n0ts.blog.service.IUsersService;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.n0ts.blog.utils.BlogConfigUtil;
import com.n0ts.blog.utils.RedisUtil;
import com.n0ts.blog.utils.TokenUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.Objects;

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
    private final RedisUtil redisUtil;
    private final ConfiguresMapper configuresMapper;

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

    @Override
    public void getCode(GetCodeDto getCodeDto) {
        EmailCodeEnum key = EmailCodeEnum.getKey(getCodeDto.getType());
        String code = RandomUtil.randomString(6);
        MailUtil.send(getCodeDto.getEmail(), StrUtil.format("{} 验证码 - {}", BlogConfigUtil.get("blog_name").getValue(), key.getName()),
                StrUtil.format("您的验证码为：{}，十分钟内有效，请勿泄露出去昂~", code), false);
        redisUtil.set(key.getKey() + getCodeDto.getEmail(), code, 10L);
    }

    @Override
    public void checkRegister() {
        if (configuresMapper.selectOne(new LambdaQueryWrapper<Configures>()
                .eq(Configures::getName, "register")).getValue().equals("0")) {
            throw new CustomException("未开启注册功能，请联系管理员");
        }
    }

    @Override
    public void register(RegisterDto registerDto) {
        EmailCodeEnum registerEnum = EmailCodeEnum.getKey(1);
        String redisKey = registerEnum.getKey() + registerDto.getEmail();
        if (!Objects.equals(redisUtil.get(redisKey), registerDto.getEmailCode())) {
            throw new CustomException("验证码错误或已过期，请重试");
        }
        if (!registerDto.getPassword().equals(registerDto.getConfirmPassword())) {
            throw new CustomException("两次密码不一致，请检查");
        }
        Users users = usersMapper.selectOne(new LambdaQueryWrapper<Users>()
                .eq(Users::getEmail, registerDto.getEmail())
                .or()
                .eq(Users::getAccount, registerDto.getAccount())
                .select(Users::getAccount, Users::getEmail));
        if (ObjectUtil.isNotEmpty(users)) {
            if (registerDto.getAccount().equals(users.getAccount())) {
                throw new CustomException("此账号已存在，请更换");
            } else if (registerDto.getEmail().equals(users.getEmail())) {
                throw new CustomException("此邮箱已存在，请更换");
            }
        }

        Users registerUser = BeanUtil.copyProperties(registerDto, Users.class);
        registerUser.setRoleId(RolesEnum.AUTHOR.getId());
        registerUser.setIntroduce("此人是懒狗，暂未编造个人介绍");
        registerUser.setHeadImage("");
        registerUser.setPassword(SecureUtil.md5(registerDto.getPassword()));
        usersMapper.insert(registerUser);
        redisUtil.delete(redisKey);
    }

    @Override
    public void forget(ForgetDto forgetDto) {
        EmailCodeEnum forgetEnum = EmailCodeEnum.getKey(2);
        if (!redisUtil.get(forgetEnum.getKey() + forgetDto.getEmail()).equals(forgetDto.getEmailCode())) {
            throw new CustomException("验证码错误或已过期，请重试");
        }
        Users users = new Users();
        users.setPassword(SecureUtil.md5(forgetDto.getPassword()));
        usersMapper.update(users, new LambdaQueryWrapper<Users>()
                .eq(Users::getEmail, forgetDto.getEmail()));
    }
}
