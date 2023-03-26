package com.n0ts.blog.service.impl;

import cn.hutool.core.bean.BeanUtil;
import cn.hutool.core.util.ObjectUtil;
import cn.hutool.core.util.StrUtil;
import cn.hutool.extra.mail.MailUtil;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.n0ts.blog.enums.ResponseStatusEnum;
import com.n0ts.blog.exception.CustomException;
import com.n0ts.blog.mapper.ArticlesMapper;
import com.n0ts.blog.mapper.CommentsMapper;
import com.n0ts.blog.mapper.UsersMapper;
import com.n0ts.blog.model.bo.TokenBo;
import com.n0ts.blog.model.dto.comment.AddCommentDto;
import com.n0ts.blog.model.dto.comment.GetArticleCommentsDto;
import com.n0ts.blog.model.dto.comment.GetCommentListDto;
import com.n0ts.blog.model.dto.comment.UpdateCommentDto;
import com.n0ts.blog.model.entity.Articles;
import com.n0ts.blog.model.entity.Comments;
import com.n0ts.blog.model.entity.Users;
import com.n0ts.blog.model.vo.comments.GetArticleCommentsVo;
import com.n0ts.blog.model.vo.comments.GetCommentListVo;
import com.n0ts.blog.service.ICommentsService;
import com.n0ts.blog.utils.BlogConfigUtil;
import com.n0ts.blog.utils.GuestUtil;
import com.n0ts.blog.utils.RedisUtil;
import com.n0ts.blog.utils.UserContextHolder;
import lombok.RequiredArgsConstructor;
import org.jetbrains.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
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
    private final UsersMapper usersMapper;

    private void newCommentNotice(Comments comments, Integer articleId) {
        Articles articles = articlesMapper.selectById(articleId);
        Users users = usersMapper.selectById(articles.getAuthor());
        MailUtil.send(users.getEmail(), StrUtil.format("[{}] 新评论：《{}》", BlogConfigUtil.get("blogTitle").getValue(), articles.getTitle()),
                StrUtil.format("您的文章《{}》有新评论\n评论者：{}（IP地址：{}）\n邮箱：{}\nURL：{}\n内容：\n{}\n\n查看：{}\n管理：{}",
                        articles.getTitle(),
                        comments.getNickName(),
                        comments.getIp(),
                        comments.getEmail(),
                        comments.getUrl(),
                        comments.getContent(),
                        "https://n0ts/" + articleId,
                        "https://n0ts/" + articleId), false);
    }

    /**
     * 不是管理员则返回 userID
     *
     * @return userID
     */
    @Nullable
    private static Integer getNoAdminUserId() {
        return UserContextHolder.isAdmin() ? null : UserContextHolder.getId();
    }

    /**
     * 递归获取子评论
     *
     * @param parentId 父评论 ID
     * @return 子评论
     */
    private List<GetArticleCommentsVo> getChildrenCommentByIds(Integer parentId, List<GetArticleCommentsVo> source) {
        List<GetArticleCommentsVo> childrenComment = source.stream().filter(c -> c.getParentId().equals(parentId)).collect(Collectors.toList());

        for (int i = 0; i < childrenComment.size(); i++) {
            int finalI = i;
            List<GetArticleCommentsVo> childrenCommentByIds = source.stream().filter(c -> c.getParentId().equals(childrenComment.get(finalI).getId())).collect(Collectors.toList());
            childrenComment.addAll(childrenCommentByIds);
        }
        return childrenComment;
    }

    @Override
    public String add(AddCommentDto addCommentDto, String agent) {
        String ip = GuestUtil.getIp();
        Long increment = redisUtil.increment("comment-limit:" + ip, 1L, 3L);
        // 三分钟内大于十次评论
        if (increment > 5) {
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
        comments.setUserId(UserContextHolder.getId());
        // QQ 邮箱获取头像
        Pattern p = Pattern.compile("(\\d+)@qq.com");
        Matcher matcher = p.matcher(addCommentDto.getEmail());
        if (matcher.find()) {
            comments.setHeadImage(StrUtil.format("https://q1.qlogo.cn/g?b=qq&nk={}&s=640", matcher.group(1)));
        }

        // 如果原先有过评论则无需审核
        if (commentsMapper.exists(new LambdaQueryWrapper<Comments>()
                .eq(Comments::getNickName, addCommentDto.getNickName())
                .eq(Comments::getUrl, addCommentDto.getUrl())
                .eq(Comments::getEmail, addCommentDto.getEmail())
                .eq(Comments::getExamine, true))) {
            comments.setExamine(true);
        }

        newCommentNotice(comments, addCommentDto.getArticleId());

        commentsMapper.insert(comments);

        if (ObjectUtil.isNotEmpty(comments.getExamine()) && comments.getExamine()) {
            return "评论成功";
        }

        return "评论成功，不过还在审核哦~";
    }

    @Override
    public IPage<GetArticleCommentsVo> getArticleComments(GetArticleCommentsDto getArticleCommentsDto) {
        IPage<GetArticleCommentsVo> articleComments = commentsMapper.getArticleComments(getArticleCommentsDto.createPage(), getArticleCommentsDto);
        List<GetArticleCommentsVo> commentsIPageRecords = articleComments.getRecords();
        List<GetArticleCommentsVo> source = commentsMapper.getChildrenCommentSource(getArticleCommentsDto.getArticleId());

        for (GetArticleCommentsVo commentsIPageRecord : commentsIPageRecords) {
            commentsIPageRecord.setChildren(getChildrenCommentByIds(commentsIPageRecord.getId(), source));
        }
        return articleComments;
    }

    @Override
    public IPage<GetCommentListVo> getList(GetCommentListDto getCommentListDto) {
        Integer userId = getNoAdminUserId();
        return commentsMapper.getList(getCommentListDto.createPage(), getCommentListDto, userId);
    }

    @Override
    public void updateCommentById(UpdateCommentDto updateCommentDto) {
        LambdaQueryWrapper<Comments> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(Comments::getId, updateCommentDto.getId());
        Integer userId = getNoAdminUserId();
        // 如果不是管理员则只能修改自己的评论
        if (ObjectUtil.isNotEmpty(userId)) {
            wrapper.eq(Comments::getUserId, userId);
        }
        commentsMapper.update(BeanUtil.copyProperties(updateCommentDto, Comments.class), wrapper);
    }

    @Override
    public void deleteCommentById(Integer commentId) {
        TokenBo tokenBo = UserContextHolder.getInfo();
        LambdaQueryWrapper<Comments> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(Comments::getId, commentId);
        // 如果不是管理员则只能操作自己的评论
        if (tokenBo.getRoleId() != 1) {
            wrapper.eq(Comments::getUserId, tokenBo.getId());
        }
        if (commentsMapper.delete(wrapper) > 0) {
            commentsMapper.delete(new LambdaQueryWrapper<Comments>().eq(Comments::getCommentId, commentId));
        }
    }

    @Override
    public void approvedComment(Integer commentId) {
        TokenBo tokenBo = UserContextHolder.getInfo();
        Comments comments = commentsMapper.selectById(commentId);
        if (ObjectUtil.isEmpty(comments)) {
            throw new CustomException("此评论不存在");
        }
        if (!articlesMapper.selectById(comments.getArticleId()).getAuthor().equals(tokenBo.getId())) {
            throw new CustomException("此文章不是你的，没有权限审核", ResponseStatusEnum.UNAUTHORIZED);
        }
    }
}
