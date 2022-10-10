package com.n0ts.blog.controller.pc;

import com.n0ts.blog.annotation.CloseAuthentication;
import com.n0ts.blog.model.ResponseResult;
import com.n0ts.blog.model.dto.article.AddArticleDto;
import com.n0ts.blog.model.dto.article.GetArticleListDto;
import com.n0ts.blog.model.dto.article.UpdateArticleDto;
import com.n0ts.blog.model.vo.article.GetArticleListVo;
import com.n0ts.blog.service.IArticlesService;
import io.swagger.annotations.Api;
import io.swagger.annotations.ApiOperation;
import lombok.RequiredArgsConstructor;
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
@RequestMapping("/api/pc/article")
@RequiredArgsConstructor
public class PcArticlesController {
    private final IArticlesService articlesService;

    @GetMapping
    @CloseAuthentication
    @ApiOperation(value = "获取文章列表", response = GetArticleListVo.class)
    public ResponseResult getList(GetArticleListDto getArticleListDto) {
        return ResponseResult.PAGE(articlesService.getPcList(getArticleListDto));
    }

    @GetMapping("{id}")
    @CloseAuthentication
    @ApiOperation("获取文章详情")
    public ResponseResult getArticle(@PathVariable Integer id) {
        return ResponseResult.OK(articlesService.getArticle(id));
    }
}
