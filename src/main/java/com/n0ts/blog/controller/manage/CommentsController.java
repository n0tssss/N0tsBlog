package com.n0ts.blog.controller.manage;

import com.n0ts.blog.annotation.AdminAuthentication;
import com.n0ts.blog.annotation.OpenLog;
import com.n0ts.blog.model.ResponseResult;
import com.n0ts.blog.model.dto.comment.GetCommentListDto;
import com.n0ts.blog.model.dto.comment.UpdateCommentDto;
import com.n0ts.blog.service.ICommentsService;
import io.swagger.annotations.Api;
import io.swagger.annotations.ApiOperation;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import javax.validation.Valid;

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

    @PutMapping
    @ApiOperation("修改评论")
    @OpenLog
    public ResponseResult updateCommentById(@Valid @RequestBody UpdateCommentDto updateCommentDto) {
        commentsService.updateCommentById(updateCommentDto);
        return ResponseResult.OK();
    }

    @DeleteMapping("{commentId}")
    @ApiOperation("删除评论")
    @OpenLog
    public ResponseResult deleteCommentById(@PathVariable Integer commentId) {
        commentsService.deleteCommentById(commentId);
        return ResponseResult.OK();
    }

    @PutMapping("{commentId}")
    @ApiOperation("审核通过")
    @AdminAuthentication
    @OpenLog
    public ResponseResult approvedComment(@PathVariable Integer commentId) {
        commentsService.approvedComment(commentId);
        return ResponseResult.OK();
    }
}
