package com.n0ts.blog.service;

import com.n0ts.blog.model.dto.comment.AddCommentDto;
import com.n0ts.blog.model.entity.Comments;
import com.baomidou.mybatisplus.extension.service.IService;

/**
 * <p>
 * 评论 服务类
 * </p>
 *
 * @author N0ts
 * @since 2022-07-03
 */
public interface ICommentsService extends IService<Comments> {

    void add(AddCommentDto addCommentDto, String agent);
}
