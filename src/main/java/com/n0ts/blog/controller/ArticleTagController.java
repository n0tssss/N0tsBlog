package com.n0ts.blog.controller;

import com.n0ts.blog.annotation.AdminAuthentication;
import com.n0ts.blog.annotation.CloseAuthentication;
import com.n0ts.blog.annotation.MasterAuthentication;
import com.n0ts.blog.model.ResponseResult;
import com.n0ts.blog.model.dto.article.tag.AddTagDto;
import com.n0ts.blog.model.dto.article.tag.GetArticleTagListDto;
import com.n0ts.blog.model.dto.article.tag.UpdateArticleTagDto;
import com.n0ts.blog.service.IArticleTagService;
import io.swagger.annotations.Api;
import io.swagger.annotations.ApiOperation;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import org.springframework.stereotype.Controller;

import javax.validation.Valid;
import java.util.List;

/**
 * <p>
 * 文章标签 前端控制器
 * </p>
 *
 * @author N0ts
 * @since 2022-07-03
 */
@RestController
@Api(tags = "文章标签")
@RequestMapping("/api/article/tag")
@RequiredArgsConstructor
public class ArticleTagController {
    private final IArticleTagService iArticleTagService;

    @PostMapping
    @ApiOperation("新增文章标签")
    @AdminAuthentication
    public ResponseResult addArticleTag(@RequestBody @Valid AddTagDto addTagDto) {
        iArticleTagService.addArticleTag(addTagDto);
        return ResponseResult.OK();
    }

    @GetMapping
    @ApiOperation("获取文章标签列表")
    @AdminAuthentication
    public ResponseResult getArticleTagList(GetArticleTagListDto getArticleTagListDto) {
        return ResponseResult.PAGE(iArticleTagService.getArticleTagList(getArticleTagListDto));
    }

    @PutMapping
    @ApiOperation("修改文章标签")
    @AdminAuthentication
    public ResponseResult updateArticleTag(@Valid @RequestBody UpdateArticleTagDto updateArticleTagDto) {
        iArticleTagService.updateArticleTag(updateArticleTagDto);
        return ResponseResult.OK();
    }

    @DeleteMapping
    @ApiOperation("删除文章标签")
    @AdminAuthentication
    public ResponseResult deleteBatchArticleTag(@Valid @RequestBody List<Integer> ids) {
        iArticleTagService.deleteBatchArticleTag(ids);
        return ResponseResult.OK();
    }

    @GetMapping("select")
    @ApiOperation("下拉框选择文章标签")
    public ResponseResult getSelectArticleTagList(String name) {
        return ResponseResult.OK(iArticleTagService.getSelectArticleTagList(name));
    }
}
