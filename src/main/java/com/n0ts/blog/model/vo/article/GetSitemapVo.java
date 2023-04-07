package com.n0ts.blog.model.vo.article;

import com.baomidou.mybatisplus.annotation.FieldFill;
import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import io.swagger.annotations.ApiModel;
import io.swagger.annotations.ApiModelProperty;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * 站点地图
 * @author N0ts
 * @date 2023/04/07 12:17
 **/
@Data
@ApiModel(description = "站点地图")
public class GetSitemapVo {
    @ApiModelProperty("loc")
    private String loc;

    @ApiModelProperty("title")
    private String title;

    public GetSitemapVo(String loc, String title) {
        this.loc = loc;
        this.title = title;
    }
}
