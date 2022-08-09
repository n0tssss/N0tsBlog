package com.n0ts.blog.mapper;

import com.n0ts.blog.model.dto.user.LoginDto;
import com.n0ts.blog.model.entity.Users;
import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import org.apache.ibatis.annotations.Param;

/**
 * <p>
 * 用户 Mapper 接口
 * </p>
 *
 * @author N0ts
 * @since 2022-07-03
 */
public interface UsersMapper extends BaseMapper<Users> {
    Users login(@Param("dto") LoginDto loginDto);
}
