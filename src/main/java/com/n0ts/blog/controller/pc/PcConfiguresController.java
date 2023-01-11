package com.n0ts.blog.controller.pc;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.n0ts.blog.annotation.CloseAuthentication;
import com.n0ts.blog.model.ResponseResult;
import com.n0ts.blog.model.dto.configure.GetConfigureDto;
import com.n0ts.blog.model.entity.Configures;
import com.n0ts.blog.service.IConfiguresService;
import io.swagger.annotations.Api;
import io.swagger.annotations.ApiOperation;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * <p>
 * 配置 前端控制器
 * </p>
 *
 * @author N0ts
 * @since 2022-07-03
 */
@Api(tags = "配置")
@RestController
@RequestMapping("/api/pc/configures")
@RequiredArgsConstructor
public class PcConfiguresController {
    private final IConfiguresService configuresService;

    @GetMapping
    @ApiOperation("获取配置")
    @CloseAuthentication
    public ResponseResult get(GetConfigureDto configureDto) {
        return ResponseResult.OK(
                configuresService.getOne(new LambdaQueryWrapper<Configures>()
                        .eq(Configures::getName, configureDto.getName()))
        );
    }
}
