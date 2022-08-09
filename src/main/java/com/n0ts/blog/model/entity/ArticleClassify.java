package com.n0ts.blog.model.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import java.io.Serializable;
import io.swagger.annotations.ApiModel;
import io.swagger.annotations.ApiModelProperty;
import lombok.Getter;
import lombok.Setter;

/**
 * <p>
 * 文章分类
 * </p>
 *
 * @author N0ts
 * @since 2022-07-03
 */
@Getter
@Setter
@TableName("article_classify")
@ApiModel(value = "ArticleClassify对象", description = "文章分类")
public class ArticleClassify implements Serializable {

    private static final long serialVersionUID = 1L;

    @ApiModelProperty("文章分类 ID")
    @TableId(value = "id", type = IdType.AUTO)
    private Integer id;

    @ApiModelProperty("文章分类名字")
    private String name;

    @ApiModelProperty("别名（URL用，英文数字即可）")
    private String alias;

    @ApiModelProperty("描述")
    private String introduce;

    @ApiModelProperty("父分类 ID")
    private Integer parentId;


}
