package com.n0ts.blog.service.impl;

import com.n0ts.blog.model.entity.Logs;
import com.n0ts.blog.mapper.LogsMapper;
import com.n0ts.blog.service.ILogsService;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import org.springframework.stereotype.Service;

/**
 * <p>
 * 日志 服务实现类
 * </p>
 *
 * @author N0ts
 * @since 2022-09-20
 */
@Service
public class LogsServiceImpl extends ServiceImpl<LogsMapper, Logs> implements ILogsService {

}
