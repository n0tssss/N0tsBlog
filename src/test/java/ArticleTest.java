import cn.hutool.core.collection.CollUtil;
import com.alibaba.fastjson.JSON;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.n0ts.blog.BlogApplication;
import com.n0ts.blog.mapper.ArticlesMapper;
import com.n0ts.blog.model.entity.Articles;
import lombok.RequiredArgsConstructor;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * @author N0ts
 * @date 2023/02/10 09:37
 **/
@SpringBootTest(classes = BlogApplication.class)
public class ArticleTest {
    @Autowired
    private ArticlesMapper articlesMapper;

    @Test
    public void test() {
        List<Articles> articles = articlesMapper.selectList(null);
        // 将全部文章内容中全部图片提取出来，并且作为数组，逗号分割后塞入到 images 字段；同时将全部文章内容去掉html标签，并且塞入到 introduction 字段
        for (Articles article : articles) {
            String content = article.getContent();
            List<String> images = new ArrayList<>();
            Pattern pattern = Pattern.compile("<img.*?src=\"(.*?)\".*?>");
            Matcher matcher = pattern.matcher(content);
            while (matcher.find()) {
                images.add(matcher.group(1));
            }
            article.setImages(CollUtil.join(images, ","));
            articlesMapper.updateById(article);

            // 去掉html标签与换行符
            String introduction = content.replaceAll("<[^>]+>", "").replaceAll("\\s*|\t|\r|\n", "");
            article.setIntroduction(introduction);
            articlesMapper.updateById(article);
        }
    }

}
