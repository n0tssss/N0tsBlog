package com.n0ts.blog.controller.manage;

import com.n0ts.blog.annotation.AdminAuthentication;
import com.n0ts.blog.annotation.OpenLog;
import com.n0ts.blog.model.ResponseResult;
import com.n0ts.blog.model.dto.article.classify.AddArticleClassifyDto;
import com.n0ts.blog.model.dto.article.classify.GetArticleClassifyListDto;
import com.n0ts.blog.model.dto.article.classify.UpdateArticleClassifyDto;
import com.n0ts.blog.service.IArticleClassifyService;
import io.swagger.annotations.Api;
import io.swagger.annotations.ApiOperation;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import org.springframework.stereotype.Controller;

import javax.validation.Valid;

/**
 * <p>
 * 文章分类 前端控制器
 * </p>
 *
 * @author N0ts
 * @since 2022-07-03
 */
@RestController
@Api(tags = "文章分类")
@RequestMapping("/api/manage/article/classify")
@RequiredArgsConstructor
public class ArticleClassifyController {
    private final IArticleClassifyService articleClassifyService;
    @PostMapping
    @ApiOperation("新增文章分类")
    @AdminAuthentication
    @OpenLog
    public ResponseResult addArticleClassify(@RequestBody @Valid AddArticleClassifyDto addArticleClassifyDto) {
        articleClassifyService.addArticleClassify(addArticleClassifyDto);
        return ResponseResult.OK();
    }

    @GetMapping
    @ApiOperation("获取文章分类")
    @AdminAuthentication
    public ResponseResult getArticleClassifyList(GetArticleClassifyListDto getArticleClassifyListDto) {
        return ResponseResult.PAGE(articleClassifyService.getArticleClassifyList(getArticleClassifyListDto));
    }

    @PutMapping
    @ApiOperation("修改文章分类")
    @AdminAuthentication
    @OpenLog
    public ResponseResult updateArticleClassify(@RequestBody @Valid UpdateArticleClassifyDto updateArticleClassifyDto) {
        articleClassifyService.updateArticleClassify(updateArticleClassifyDto);
        return ResponseResult.OK();
    }

    @DeleteMapping
    @ApiOperation("删除文章分类")
    @AdminAuthentication
    @OpenLog
    public ResponseResult deleteArticleClassify(Integer id) {
        articleClassifyService.deleteArticleClassify(id);
        return ResponseResult.OK();
    }

    @GetMapping("select")
    @ApiOperation("下拉框选择文章分类")
    public ResponseResult getSelectArticleClassifyList(String name) {
        return ResponseResult.OK(articleClassifyService.getSelectArticleClassifyList(name));
    }
}
