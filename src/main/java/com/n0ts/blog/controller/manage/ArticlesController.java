package com.n0ts.blog.controller.manage;

import com.n0ts.blog.annotation.OpenLog;
import com.n0ts.blog.model.ResponseResult;
import com.n0ts.blog.model.dto.article.AddArticleDto;
import com.n0ts.blog.model.dto.article.GetArticleListDto;
import com.n0ts.blog.model.dto.article.UpdateArticleDto;
import com.n0ts.blog.model.vo.article.GetArticleListVo;
import com.n0ts.blog.service.IArticlesService;
import io.swagger.annotations.Api;
import io.swagger.annotations.ApiOperation;
import lombok.RequiredArgsConstructor;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import javax.validation.Valid;
import java.util.List;

/**
 * <p>
 * 文章 前端控制器
 * </p>
 *
 * @author N0ts
 * @since 2022-07-03
 */
@RestController
@Api(tags = "文章")
@RequestMapping("/api/manage/article")
@RequiredArgsConstructor
@Validated
public class ArticlesController {
    private final IArticlesService articlesService;

    @PostMapping
    @ApiOperation("发布文章")
    @OpenLog
    public ResponseResult addArticle(@Valid @RequestBody AddArticleDto addArticleDto) {
        Integer id = articlesService.addArticle(addArticleDto);
        return ResponseResult.OK(id);
    }

    @GetMapping
    @ApiOperation(value = "获取文章列表", response = GetArticleListVo.class)
    public ResponseResult getList(GetArticleListDto getArticleListDto) {
        return ResponseResult.PAGE(articlesService.getList(getArticleListDto));
    }

    @GetMapping("{id}")
    @ApiOperation("获取文章详情")
    public ResponseResult getArticle(@PathVariable Integer id) {
        return ResponseResult.OK(articlesService.getArticle(id));
    }

    @PutMapping
    @ApiOperation("修改文章")
    @OpenLog
    public ResponseResult updateArticle(@Valid @RequestBody UpdateArticleDto updateArticleDto) {
        articlesService.updateArticle(updateArticleDto);
        return ResponseResult.OK();
    }

    @DeleteMapping
    @ApiOperation("删除文章")
    @OpenLog
    public ResponseResult delArticle(@RequestBody List<Integer> articleIds) {
        articlesService.delArticle(articleIds);
        return ResponseResult.OK();
    }

    @PostMapping("wordpress")
    @ApiOperation("修复 WordPress 文章数据")
    public ResponseResult repairWordpressArticle() {
        articlesService.repairWordpressArticle();
        return ResponseResult.OK();
    }
}
