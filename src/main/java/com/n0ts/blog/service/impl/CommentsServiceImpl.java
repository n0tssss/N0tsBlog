package com.n0ts.blog.service.impl;

import cn.hutool.core.bean.BeanUtil;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.n0ts.blog.exception.CustomException;
import com.n0ts.blog.mapper.ArticlesMapper;
import com.n0ts.blog.model.dto.comment.AddCommentDto;
import com.n0ts.blog.model.entity.Articles;
import com.n0ts.blog.model.entity.Comments;
import com.n0ts.blog.mapper.CommentsMapper;
import com.n0ts.blog.service.ICommentsService;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.n0ts.blog.utils.GuestUtil;
import com.n0ts.blog.utils.RedisUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import javax.servlet.http.HttpServletRequest;

/**
 * <p>
 * 评论 服务实现类
 * </p>
 *
 * @author N0ts
 * @since 2022-07-03
 */
@Service
@RequiredArgsConstructor
public class CommentsServiceImpl extends ServiceImpl<CommentsMapper, Comments> implements ICommentsService {
    private final RedisUtil redisUtil;
    private final CommentsMapper commentsMapper;
    private final ArticlesMapper articlesMapper;

    @Override
    public void add(AddCommentDto addCommentDto, String agent) {
        // 五分钟内限制
        String ip = GuestUtil.getIp();
        Long increment = redisUtil.increment("comment-limit:" + ip, 1L, 3L);
        if (increment > 10) {
            throw new CustomException("您的评论太快啦，稍后再来评论吧~");
        }

        if (!articlesMapper.exists(new LambdaQueryWrapper<Articles>()
                .eq(Articles::getId, addCommentDto.getArticleId())
                .eq(Articles::getIsDraft, false))) {
            throw new CustomException("评论失败，文章已经跑路了");
        }

        Comments comments = BeanUtil.copyProperties(addCommentDto, Comments.class);
        comments.setIp(ip);
        comments.setAgent(((ServletRequestAttributes) RequestContextHolder.getRequestAttributes()).getRequest().getHeader("user-agent"));
        commentsMapper.insert(comments);
    }
}
