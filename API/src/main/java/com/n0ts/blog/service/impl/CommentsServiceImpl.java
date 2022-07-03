package com.n0ts.blog.service.impl;

import com.n0ts.blog.model.entity.Comments;
import com.n0ts.blog.mapper.CommentsMapper;
import com.n0ts.blog.service.ICommentsService;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import org.springframework.stereotype.Service;

/**
 * <p>
 * 评论 服务实现类
 * </p>
 *
 * @author N0ts
 * @since 2022-07-03
 */
@Service
public class CommentsServiceImpl extends ServiceImpl<CommentsMapper, Comments> implements ICommentsService {

}
