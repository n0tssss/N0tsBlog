package com.n0ts.blog.controller.pc;

import com.n0ts.blog.annotation.CloseAuthentication;
import com.n0ts.blog.exception.CustomException;
import com.n0ts.blog.model.ResponseResult;
import com.n0ts.blog.model.dto.comment.AddCommentDto;
import com.n0ts.blog.model.dto.comment.GetArticleCommentsDto;
import com.n0ts.blog.service.ICommentsService;
import com.n0ts.blog.utils.ArticleUtil;
import io.swagger.annotations.Api;
import io.swagger.annotations.ApiOperation;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import javax.validation.Valid;
import java.util.Map;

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
@RequestMapping("/api/pc/comment")
@RequiredArgsConstructor
public class PcCommentsController {
    private final ICommentsService commentsService;

    @PostMapping
    @ApiOperation("给文章评论")
    @CloseAuthentication
    public ResponseResult add(@Valid @RequestBody AddCommentDto addCommentDto, @RequestHeader Map<String, String> heads) {
        ArticleUtil.checkArticlePassword(addCommentDto.getArticleId(), addCommentDto.getPassword());
        commentsService.add(addCommentDto, heads.get("user-agent"));
        return ResponseResult.OK();
    }

    @GetMapping
    @ApiOperation("获取文章下评论")
    @CloseAuthentication
    public ResponseResult getArticleComments(@Valid GetArticleCommentsDto getArticleCommentsDto) {
        ArticleUtil.checkArticlePassword(getArticleCommentsDto.getArticleId(), getArticleCommentsDto.getPassword());
        return ResponseResult.PAGE(commentsService.getArticleComments(getArticleCommentsDto));
    }
}
