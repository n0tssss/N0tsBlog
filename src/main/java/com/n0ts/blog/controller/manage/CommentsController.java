package com.n0ts.blog.controller.manage;

import com.n0ts.blog.model.ResponseResult;
import com.n0ts.blog.model.dto.comment.GetCommentListDto;
import com.n0ts.blog.service.ICommentsService;
import io.swagger.annotations.Api;
import io.swagger.annotations.ApiOperation;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.RestController;

/**
 * <p>
 * 评论 前端控制器
 * </p>
 *
 * @author N0ts
 * @since 2022-07-03
 */
@Api(tags = "评论")
@RestController
@RequestMapping("/api/manage/comment")
@RequiredArgsConstructor
public class CommentsController {
    private final ICommentsService commentsService;
    @GetMapping
    @ApiOperation("获取评论列表")
    public ResponseResult getList(GetCommentListDto getCommentListDto) {
        return ResponseResult.PAGE(commentsService.getList(getCommentListDto));
    }
}
