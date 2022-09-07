package com.n0ts.blog.service.impl;

import cn.hutool.core.bean.BeanUtil;
import cn.hutool.core.util.StrUtil;
import cn.hutool.extra.mail.MailUtil;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.n0ts.blog.exception.CustomException;
import com.n0ts.blog.mapper.ArticlesMapper;
import com.n0ts.blog.model.dto.comment.AddCommentDto;
import com.n0ts.blog.model.dto.comment.GetArticleCommentsDto;
import com.n0ts.blog.model.entity.Articles;
import com.n0ts.blog.model.entity.Comments;
import com.n0ts.blog.mapper.CommentsMapper;
import com.n0ts.blog.model.vo.comments.GetArticleCommentsVo;
import com.n0ts.blog.service.ICommentsService;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.n0ts.blog.utils.GuestUtil;
import com.n0ts.blog.utils.RedisUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import javax.servlet.http.HttpServletRequest;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.stream.Collectors;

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

    private void newCommentNotice(String mail, String content) {
        MailUtil.send(mail, "N0ts Blog 新评论", StrUtil.format(""), false);
    }

    @Override
    public void add(AddCommentDto addCommentDto, String agent) {
        String ip = GuestUtil.getIp();
        Long increment = redisUtil.increment("comment-limit:" + ip, 1L, 3L);
        // 三分钟内大于十次评论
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

        // 如果原先有过评论则无需审核
        if (commentsMapper.exists(new LambdaQueryWrapper<Comments>()
                .eq(Comments::getNickName, addCommentDto.getNickName())
                .eq(Comments::getUrl, addCommentDto.getUrl())
                .eq(Comments::getEmail, addCommentDto.getEmail()))) {
            comments.setExamine(true);
        } else {
            newCommentNotice(addCommentDto.getEmail(), addCommentDto.getContent());
        }

        commentsMapper.insert(comments);
    }

    @Override
    public IPage<GetArticleCommentsVo> getArticleComments(GetArticleCommentsDto getArticleCommentsDto) {
        IPage<GetArticleCommentsVo> articleComments = commentsMapper.getArticleComments(getArticleCommentsDto.createPage(), getArticleCommentsDto);
        List<GetArticleCommentsVo> commentsIPageRecords = articleComments.getRecords();
        List<Integer> commentIds = commentsIPageRecords.stream().map(GetArticleCommentsVo::getId).collect(Collectors.toList());
        List<Comments> childrenComment = commentsMapper.selectList(new LambdaQueryWrapper<Comments>().in(Comments::getCommentId, commentIds));
        HashMap<Integer, List<GetArticleCommentsVo.children>> childrenCommentMap = childrenComment.stream().reduce(new HashMap<>(), (map, obj) -> {
            map.compute(obj.getCommentId(), (key, value) -> {
                if (value == null)
                    value = new ArrayList<>();
                value.add(BeanUtil.copyProperties(obj, GetArticleCommentsVo.children.class));
                return value;
            });
            return map;
        }, (x, y) -> x);
        for (GetArticleCommentsVo commentsIPageRecord : commentsIPageRecords) {
            commentsIPageRecord.setChildren(childrenCommentMap.get(commentsIPageRecord.getId()));
        }
        return articleComments;
    }
}
