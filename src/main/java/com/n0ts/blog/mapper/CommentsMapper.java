package com.n0ts.blog.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.n0ts.blog.model.dto.comment.GetArticleCommentsDto;
import com.n0ts.blog.model.dto.comment.GetCommentListDto;
import com.n0ts.blog.model.entity.Comments;
import com.n0ts.blog.model.vo.comments.GetArticleCommentsVo;
import com.n0ts.blog.model.vo.comments.GetCommentListVo;
import org.apache.ibatis.annotations.MapKey;
import org.apache.ibatis.annotations.Param;

import java.util.List;
import java.util.Map;

/**
 * <p>
 * 评论 Mapper 接口
 * </p>
 *
 * @author N0ts
 * @since 2022-07-03
 */
public interface CommentsMapper extends BaseMapper<Comments> {

    IPage<GetArticleCommentsVo> getArticleComments(IPage<Comments> page, @Param("dto") GetArticleCommentsDto getArticleCommentsDto);

    IPage<GetCommentListVo> getList(IPage<Comments> page, @Param("dto") GetCommentListDto getCommentListDto, @Param("userId") Integer userId);

    List<GetArticleCommentsVo> getChildrenCommentByIds(@Param("ids") List<Integer> commentIds);
    List<GetArticleCommentsVo> getChildrenCommentSource(Integer articleId);
}
