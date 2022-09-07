package com.n0ts.blog.mapper;

import com.baomidou.mybatisplus.core.metadata.IPage;
import com.n0ts.blog.model.dto.comment.GetArticleCommentsDto;
import com.n0ts.blog.model.entity.Comments;
import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.n0ts.blog.model.vo.comments.GetArticleCommentsVo;
import org.apache.ibatis.annotations.Param;

import java.util.List;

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
}
