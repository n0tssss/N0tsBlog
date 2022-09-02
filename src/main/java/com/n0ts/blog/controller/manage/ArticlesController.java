package com.n0ts.blog.controller.manage;

import com.github.xiaoymin.knife4j.annotations.ApiOperationSupport;
import com.n0ts.blog.model.ResponseResult;
import com.n0ts.blog.model.dto.article.AddArticleDto;
import com.n0ts.blog.model.dto.article.GetArticleListDto;
import com.n0ts.blog.model.vo.article.GetArticleListVo;
import com.n0ts.blog.service.IArticlesService;
import io.swagger.annotations.Api;
import io.swagger.annotations.ApiOperation;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import org.springframework.stereotype.Controller;

import javax.validation.Valid;
import javax.websocket.server.PathParam;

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
public class ArticlesController {
    private final IArticlesService articlesService;

    @PostMapping
    @ApiOperation("发布文章")
    public ResponseResult add(@Valid @RequestBody AddArticleDto addArticleDto) {
        Integer id = articlesService.add(addArticleDto);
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
}
