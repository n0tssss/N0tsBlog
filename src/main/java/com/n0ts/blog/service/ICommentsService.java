package com.n0ts.blog.service;

import com.baomidou.mybatisplus.core.metadata.IPage;
import com.n0ts.blog.model.dto.comment.AddCommentDto;
import com.n0ts.blog.model.dto.comment.GetArticleCommentsDto;
import com.n0ts.blog.model.dto.comment.GetCommentListDto;
import com.n0ts.blog.model.dto.comment.UpdateCommentDto;
import com.n0ts.blog.model.entity.Comments;
import com.baomidou.mybatisplus.extension.service.IService;
import com.n0ts.blog.model.vo.comments.GetArticleCommentsVo;
import com.n0ts.blog.model.vo.comments.GetCommentListVo;

/**
 * <p>
 * 评论 服务类
 * </p>
 *
 * @author N0ts
 * @since 2022-07-03
 */
public interface ICommentsService extends IService<Comments> {

    String add(AddCommentDto addCommentDto, String agent);

    IPage<GetArticleCommentsVo> getArticleComments(GetArticleCommentsDto getArticleCommentsDto);

    IPage<GetCommentListVo> getList(GetCommentListDto getCommentListDto);

    void updateCommentById(UpdateCommentDto updateCommentDto);

    void deleteCommentById(Integer commentId);

    void approvedComment(Integer commentId);
}
