# N0ts Blog · Nuxt 单应用版

将[原博客前端](https://github.com/n0tssss/N0tsBlogWeb)与[后端](https://github.com/n0tssss/N0tsBlog)合入一个可部署应用：Nuxt 4 负责 SSR/Vue/Nitro，`node:sqlite` 负责持久化，**运行时不需要 Java、MySQL 或 Redis**。原仓库不在此目录中，也未被覆盖。

> 状态：可构建、已通过本地自动化及像素级视觉回归验收的独立 Nuxt 全栈应用及写作台。公开核心页面已按原 N0tsBlogWeb 的模板、样式和 Element Plus 中文语言配置还原。经你明确授权后，已从原 MySQL 库只读迁移真实业务数据到本地 `.data/blog.sqlite`；真实数据不进 Git，生产部署目录中的数据库与运行密钥也保持私有。自动化测试使用临时 SQLite 与合成夹具，不会修改真实库；真实 SMTP 投递、公网 HTTPS 证书与生产运行由部署环境（宝塔/反向代理）维护。

## 运行与首次初始化

环境：Node.js 22.23.4（或支持 `node:sqlite` 的受支持新版本）、64 位 Windows/Linux。生产部署仅需 Node 与下列文件。

```powershell
npm ci
npm run build
# 将 .env.example 复制为 .env，按实际域名、代理与端口修改
$env:NUXT_ADMIN_EMAIL='owner@example.com'
$env:NUXT_ADMIN_PASSWORD='使用你自己的长随机密码'
$env:NUXT_ADMIN_INITIALIZE='1'
npm start
```

在空数据库首次启动时创建站长、一个默认分类和基础导航。密码至少 12 位；环境变量仅用于初始化，**初始化后去掉这三个变量**再启动。`/auth/verify` 用账号或邮箱登录，`/manage` 是统一管理入口。不要将 `.data`、管理员环境变量或恢复密钥提交到仓库。初始化不会创建虚构的线上文章。

`npm start` 使用 Node 22 的 `--env-file-if-exists=.env` 自动读取生产工作目录的 `.env`；如果部署平台（例如宝塔）直接运行构建入口或使用 `node .output/server/index.mjs`，`.env` 不会被自动读取，需要把同样的变量配置到进程环境或启动命令中。进程环境优先于 `.env`；给出 `PORT`、`HOST`、`NUXT_SITE_URL` 等后无需在服务器重新构建，使用本地构建好的 `.output` 即可低内存运行。

- 默认数据库：`.data/blog.sqlite`；可在运行环境设置 `NUXT_DATABASE_PATH` 指向外部绝对路径。
- 默认首次启动自动在数据库目录生成 `runtime.secret` 作为加密与备份密钥。生产建议用 `NUXT_BACKUP_SECRET` 显式注入长随机值；恢复和阅读验证必须复用同一密钥。
- 要重置忘记的站长密码：明确设置 `NUXT_ADMIN_RESET=<新的一次性值>`、`NUXT_ADMIN_PASSWORD=<新密码>` 后重启；会撤销已有后台登录。完成后去掉这两个环境变量。该操作只更新站长，不会降级其他账号。
- `NUXT_SITE_URL` 设置对外源地址（否则为 `http://localhost:3000`）；反代 HTTPS 后也要设置真实源地址。
- `NUXT_TRUST_PROXY=true` 仅在可信反向代理正确覆写 `X-Forwarded-For` 时启用。错误开启会让限速率/IP 判定可被绕过。
- 演示夹具与真实库必须使用不同文件：`$env:NITRO_PRESET='preview-fixture'; $env:NUXT_DATABASE_PATH='.data/preview.sqlite'; npm start`。示例账号 `owner` / `!preview-disabled!`。不要在 `.data/blog.sqlite` 上启用 `preview-fixture`；自动化测试始终使用自己的临时库。

## 功能地图

| 路径 | 用途 |
|---|---|
| `/`、`/category/*`、`/search` | 原站首页双列瀑布流、窄屏列表回退、分类/搜索计数、分页、卡片入场和悬停动画 |
| `/tag/*`、`/archive`、`/friend` | 重写新增的标签、归档、友链视图，复用原站主题变量、卡片、分栏与链接样式 |
| `/[id].html`、`/别名` | SSR 文章、HTML 白名单净化、代码高亮、图片查看器、评论及回复、阅读计数、SEO/结构化数据 |
| `/manage`、`/manage/articles`、`/manage/articles/[id]` | 写作台、文章筛选/上下架/批量删除；HTML 编辑、标题、分类标签、摘要封面、别名、SEO、发布/草稿；已发布文章继续编辑不会意外下线；草稿预览只对已登录作者显示安全外壳（不回显正文）；每次实质修改保留历史版本（最多 20 条）并可在线恢复 |
| `/manage/comments`、`/manage/categories`、`/manage/links`、`/manage/menus` | 评论审核、置顶、回复层级与删除；分类/标签管理；友链与导航分组/菜单管理 |
| `/manage/settings`、`/manage/profile` | 站点配置、主题色（默认 `#5fb4f1`，同步博客前台与写作台）、首页推荐、操作日志、出站邮件、SMTP、密码/昵称、加密备份 |

管理接口声明资源范围，公共 DTO 不直接暴露内部表、密码哈希、邮箱设置或 SMTP 凭据。后台会话使用 HttpOnly Cookie，写请求同时校验同源和 CSRF；普通访客登录/评论凭证与管理员会话隔离。自动化测试以站长角色验证了未登录 401、跨站/缺 CSRF 写入 403、草稿 ID 不公开，以及分类/标签、友链、菜单、评论审核/置顶/删除、首页推荐、昵称、密码轮换、备份下载/校验/登出等路径；**作者/普通管理员等更细粒度的 RBAC 组合未做同等覆盖，部署前建议按实际账号复核**。RBAC 是个人博客的轻量实施：站长/高级角色可管理站点设置、分类、友链、菜单等，作者可写自己的文章和管理对应评论，不能自我提权。**没有提供公共提权或公开管理员注册入口。**

## 原站样式还原与视觉回归

公开站不再使用近似的重排主题，而是恢复原 [N0tsBlogWeb](https://github.com/n0tssss/N0tsBlogWeb) 的 DOM 结构、CSS 选择器和响应式规则：

- `app.vue` 的 `#blank / #main / #nuxtPage / #main.mainShow`、原站 `global.less` 与 `themes.less`（含暗色变量和高亮配色）、Element Plus 2.9.4 全量样式与 `zh-cn` locale。
- `SiteChrome.vue` 按原 `headerCom / sideBarCom / footerCom / sideMenuCom` 还原：桌面圆角悬浮页头、分组下拉、滚动隐藏、头像卡片、时间/搜索侧栏、返回顶部/切换主题方块、页脚倒计时；样式来自 `app/assets/css/legacy-chrome.less`。
- `ArticleList.vue` 按原 `articleListCom.vue` 还原：两列瀑布流、≤1225px 列表回退、时间轴圆点、卡片缩放入场、悬浮位移、搜索/分类计数与 Element Plus 分页；样式来自 `legacy-article-list.less`。按后续要求，卡片 `introduction` 在桌面与移动端统一为**单行省略**（`white-space:nowrap / overflow:hidden / text-overflow:ellipsis`），不再被长摘要撑成多行；文章标题、封面和原有卡片交互保持不变。
- `ArticleReader.vue` 与 `[id].vue` 按原 `pages/[id].vue` 还原：正文标题、引用/小标题/列表、代码高亮与行号、图片灯箱、评论输入与嵌套回复样式；样式来自 `legacy-article.less`。文章页在 `#articleInfo` 内新增原生可聚焦的「← 返回列表」按钮，桌面和移动端都为标题预留空间，不遮挡正文；从首页/分类等站内列表进入时返回原页面栈位置，冷启动直接打开文章时返回首页。
- 同时修复了公开配置 DTO 未被页面外壳正确解包，导致站点副标题、站长名与简介显示空白的问题。原站没有写作台页面，因此 `/manage` 仍使用独立的工作台样式，避免公共主题的 `.title` 等规则污染后台。
- 示例头像 `/avatars/n0ts.svg`、`/avatars/mint.svg`、`/avatars/peach.svg` 曾因 SVG 画布比例与图案错位，在 `object-fit: cover` 下只露出局部而被裁坏；现已改为占满画布的方形原创矢量头像（站长天蓝 N 字徽标，评论者薄荷/蜜桃色姓氏字牌），并设置明确的宽高和 viewBox。它们是**演示夹具**，不是你的真实照片；正式使用时在管理后台设置你自己的头像地址，或替换对应静态文件即可。
- 写作台使用与博客一致的浅蓝/白色调，并在「站点设置 → 主题外观」中提供主题色设置（默认 `#5fb4f1`）。主题色保存后同步刷新前台 `--theme-color`、Element Plus 主色与后台 `--accent` 等 CSS 变量，无需重新构建。后台的下拉框、输入框、文本域、复选框和颜色选择器统一封装在 `app/components/Ui*.vue`，底层仍渲染原生表单元素以保留键盘操作与自动化兼容性。

`tests/visual-baseline/` 最初 16 张截图来自**原始 N0tsBlogWeb 源码**（隔离副本，使用本项目临时夹具 API 和本地图片）的真实 Chromium 渲染。此次按需求调整单行摘要、文章返回按钮和持久化页面布局后，受影响的基线已用**最终实现的同一套合成夹具**重新实拍，其余基线保持；所以现在它锁定的是已验收的新设计，不再声称每个像素都与旧站相同。`npm run test:visual` 将当前构建逐像素比较，只屏蔽实时跳秒的页脚时钟和可由用户更换的头像内容区域（头像仍单独断言加载、原始尺寸、正方形比例与容器尺寸）。最终构建 16/16 基线匹配率均为 **100.000%**（0 个不同像素），并额外断言摘要高度固定为 23px、所有卡片摘要 `ellipsis/nowrap` 生效、栏宽仍为原来的 920px。刷新后的实拍截图与报告在 [docs/screenshots](docs/screenshots/)。

## 无缝导航与页面栈

公开站在 `app.vue`、`layouts/site.vue`、`public-stack.css` 中使用 Nuxt 原生 `<NuxtPage>` 的 KeepAlive + 自定义方向过渡，而不是全页刷新：

- **公共外壳常驻**：`PublicShell` 提升为公开路由共用的 `site` layout，页头、侧栏、页脚和搜索框在站内切换时是同一个 DOM 实例，不再整屏复制或跟着页面滑动。只有 `.page-main` 里的路由内容参与动画；过渡到文章时动画根节点就是 `#articleInfo` 本身，后退时也只有该正文容器从内容列右侧滑出。面包屑式的页头下拉、主题按钮、搜索输入不会随文章进出被重建。
- **前进只滑入正文容器**：从首页点文章时，旧首页列表留在原内容列及原滚动位置作为底层；新的 `#articleInfo` 在 `.page-main` 内从右向左滑入，铺满内容列后外层文档滚动回到文章顶部；页面外壳全程留在原处。外链式整屏 sheet 已移除。
- **后退只滑出正文容器**：浏览器返回或文章内「返回列表」按钮触发栈内后退时，`#articleInfo` 保持自己离开时的可见内容切片（通过局部 Y 锚点补偿）向右滑出，底层缓存列表已经位于原来的滚动高度、搜索输入和卡片 DOM 状态。前进历史也恢复相应文章条目的滚动位置；支持 首页 → 分类 → 文章 → 返回按钮 → 返回 的多层栈。
- **URL 是唯一入口**：文章、分类、搜索、归档、友链等 URL 都由 Nuxt 路由生成，复制到新浏览器窗口或无痕配置可直接访问。冷启动/刷新某个 URL 时不会伪造底下的首页，而是 SSR 直接输出该 URL 对应的数据库记录和 SEO；冷启动文章的返回按钮回到首页；只有同一会话内已缓存的公开页面才叠放。写作台/登录页不进入公开页面栈，也不会被缓存。
- **实现边界**：缓存键为公开页面的 `route.fullPath`，最多 16 个条目；跨域外链、下载、退出登录、`target=_blank` 等不走栈内动画。若浏览器不支持或禁用动画/开启 `prefers-reduced-motion`，仍然正确更新 URL、缓存和滚动位置，只缩短滑动时长。

`npm run test:navigation` 用真实浏览器逐帧断言只有内容根节点（文章即 `#articleInfo`）水平滑动、公共外壳节点标记不变、底层列表在未被覆盖时保持离开滚动、新正文落位后才回顶、返回后缓存列表/搜索输入仍在、局部 Y 锚点保留文章滚动切片、前进历史恢复偏移、多层栈、冷启动分享链接，以及 390px 移动端相同的滑入/返回与按钮可点击/不溢出。它不是只比较最终 URL 的业务测试。

## 数据导入

运行时读取的博客标题/副标题/描述/站长资料/备案/导航、文章正文与摘要/标签/分类、评论层级与审核状态、友链和首页推荐都来自 SQLite，不是构建进前端的静态内容。文章 URL 的 SSR 直接按数据库 ID/别名查询；`npm run test:persistence` 会在**非预览模式**的全新临时库上验证：首次初始化站长 → 登录后更新站点设置并发布文章 → 向数据库写入评论 → 停进程 → 移除初始化环境变量重启 → 未登录请求的设置、文章正文、评论 API 与分享 URL 的 SSR 全部保留，密码以 scrypt 哈希保存且预览夹具口令不可登录。

### 已导入的真实数据（2026-12-22）

`npm run db:import-original -- .data/blog.sqlite` 连接原 MySQL 5.7 库，在一个只读事务中读取并写入独立的临时 SQLite，校验完整性、外键、记录数与公开计数后原子改名。不会对源库执行 INSERT/UPDATE/DELETE。默认从同级原仓库的 `application.yml` 读取连接信息，也可通过 `LEGACY_MYSQL_HOST / PORT / DATABASE / USER / PASSWORD` 环境变量覆盖；不要把密码写入脚本或提交。

| 数据 | 原 MySQL | 导入 SQLite | 说明 |
|---|---:|---:|---|
| 管理员 | 1 | 1 | 保留 `N0ts` 账号、昵称、邮箱、个人资料与原 BCrypt 密码哈希；首次成功登录自动升级 scrypt 并撤销旧会话 |
| 站点/个人配置 | 19 | 22 | 保留真实标题、副标题、描述、关键词、站长头像 URL、站长简介、备案等；原拼写 `footeCode` 归一为 `footerCode`，补齐新版所需的 3 个私密默认项 |
| 分类 | 3 | 3 | 日常 / 我的项目 / 笔记，保留原 ID、别名 |
| 标签 | 67 | 67 | 全部保留；25 个别名修复了旧数据重复百分号编码/截断问题，中文标签可直接使用 |
| 文章 | 130 | 130 | 全部已发布，保留原 ID、标题、正文、正文封面/摘要、作者、阅读数、创建/更新时间、别名；130 篇原数据中的 5 篇另存有 `contentHtml`，旧前端实际读取的是 `content`，故仍以后者为正文来源 |
| 文章-标签关系 | 203 | 202 | 跳过 1 条指向已删除文章/标签的悬空关系 |
| 评论 | 721 | 719 | 721 条都是已审核记录；跳过 2 条所属文章已删除的悬空评论，保留全部有效根评论/嵌套回复及真实时间 |
| 友链 | 40 | 40 | 全部保留原 ID 与资料；原 Java `PcLinksController` 用 `visible=false` 表示公开展示，原库 40 条均为 0，因此导入时翻转为本项目 `visible=1` 的含义，真实友链全部公开显示 |
| 导航分组 / 菜单 | 3 / 9 | 3 / 9 | 保留头部、页脚、侧边组；将 3 条挂在父菜单下但 `group_id=0` 的子菜单归回父菜单组，恢复“分类”下拉层级 |

**原库自身的三处悬空分类引用**：文章 ID 2、155、332 的 `classify_id=11` 在 `article_classify` 中已不存在（原库仅分类 1、28、57）。新库不能保留违反外键的引用，故三篇均归入首个真实分类「日常」并保留正文，未伪造原分类名称。`logs`（19 条旧后台操作记录）、`sessions`、与博客无关的 `test_variants` 空表未导入；旧会话与 Redis 认证也不复用。`docs/screenshots` 的像素基线是合成夹具，不包含这些真实业务数据。

导入后的真实库只保存在本机 `.data/blog.sqlite`（被 `.gitignore` 和发布归档排除，不应发给别人）。换机器时可自行重跑只读导入；数据库账号密码不要放进 README、命令历史或归档。旧接口 `https://blogapi.n0ts.top` 已停用，本项目的 Nitro API 直接提供真实数据。第三方远程图片/站长 QQ 头像依赖原外链可访问性；评论无头像时按原站规则尝试 Gravatar，失败回退到本地演示头像。

## SMTP 与读者验证

SMTP 可选，公开阅读不需要邮箱。设置页的「验证连接并保存」会尝试投递测试邮件；或使用环境变量托管配置：

```powershell
$env:NUXT_SMTP_URL='smtps://sender@example.com:authorization-code@smtp.example.com:465'
$env:NUXT_SMTP_FROM='N0ts Blog <sender@example.com>'
```

SMTP 变量存在时设置页面会显示环境托管。需要提供商支持投递；测试邮件和实际收件箱送达是两个验收项。验证码/确认邮件应由你自己的域名发出。

有邮箱验证功能的文章在公开 DTO 中不泄露正文、密码或哈希。需配置 SMTP 与固定密钥。阅读链接通过邮件绑定当前浏览器；评论确认后才进入审核队列，已批准用户经可信校验可复用评论资格。为防刷与规避滥用，默认不会给陌生邮箱直接发帖，且部署者仍需接好公网站点地址、HTTPS 和 Cookie 策略。对于私人阅读的高保证场景，本实现仍是密码加密访问验证，不是离线 E2EE 或对抗数据库被完全控制的系统。

## 备份与恢复

管理员在「账号与安全」下载 `.blogbackup`（AES-256-GCM 加密全部 SQLite 内容），上传验证只解密到临时文件并检查数据库完整性和站长账号，不会覆盖在线库。保留同一份 `NUXT_BACKUP_SECRET` 和恢复文件；没有密钥的备份不可恢复。

**恢复必须停服务**。用离线工具（它使用原数据密钥）：

```powershell
node scripts/restore.mjs backup.blogbackup .data/blog.sqlite
```

脚本校验 AES-GCM 标签、SQLite 完整性和管理员，先保留原库（若已有），再原子替换数据库；检测残留 WAL/SHM 时拒绝覆盖，避免漏过未落盘数据。先做一次**独立临时目录**的恢复演练，确认能启动并计数一致。

## 性能与实测边界

单 Node 进程、一个 SQLite 连接、WAL、语句缓存；公开配置/列表/文章读取有有界、短时内存缓存，设置及文章等写操作会失效关联缓存。身份信息、管理接口及表单响应不使用公共缓存；静态资源在构建时压缩。Node 服务端包仍含 Nitro 运行时，不是无依赖静态博客。管理侧读取不进公共缓存，后台计数与排期图已移除虚构数据；FTS 中文搜索仍用参数化子串查询。

同一服务端产物的本地合成流量采样记录见根目录 `perf-results.json`（`node scripts/measure.mjs` 或 `npm run start:memory`）。脚本在端口启动独立 Node 实例，只使用临时库；不要把 `NITRO_PRESET=preview-fixture` 用于真实数据。**完成单行摘要、常驻外壳和局部 `articleInfo` 过渡后的最终构建**最近一次采样为：混合首页/归档 SSR（60 请求，并发 20）p95 约 591 ms、p50 约 460 ms（含至少一页 SSR 的混合负载，不是纯首页）；公开配置/文章/列表 API p95 分别约 24.6/17.8/19.3 ms，后台受保护读取（含合成内存检测）p95 约 34.8 ms；各阶段实时访问的单 Node 进程 RSS 样本约 94–117 MiB（非峰值或容量承诺）。采样为 400 次各公开接口、80 次后台读取，失败数均为 0。具体数值与各具名端点状态见该 JSON 文件；它们仅是本机隔离夹具样本，不是公网 SLA 或与旧 Java 服务的速度对比。真实库上的快速浏览器验收另行确认了页面行为，但没有把合成基准数字冒充真实流量容量测试。

## 自动检查

所有自动化均使用临时 SQLite、合成夹具和本地回环端口，不会接触线上数据库、真实邮箱或远端仓库。构建后执行：

```powershell
npm run check                 # 样式/模板检查 + vitest 单测 + 严格服务端/客户端类型检查
npm test                      # vitest（12 项）+ 核心数据往返与备份加密子测试（2 项）
npm run test:e2e              # Chromium/Edge：9 项真实页面流程（需先 npm run build）
npm run test:management       # 管理 API CRUD、权限、CSRF、密码轮换与备份校验（8 组）
npm run test:visual           # 真实 Chromium 截图：原站 16 张像素基线、交互状态、后台 9 页布局
npm run test:navigation       # 真实 Chromium：仅内容列滑入/滑出、常驻外壳、返回按钮、滚动恢复、移动端与冷启动（7 组）
npm run test:persistence      # 生产模式空库初始化 -> 设置/文章写入 -> 重启 -> 未登录读取（2 组）
npm run test:restore          # 加密备份下载 -> 隔离临时目录离线恢复 -> 错误密钥拒绝
npm run start:memory          # 可选：按 README 说明重新生成本地采样，不修改真实数据
```

浏览器 E2E 覆盖 SSR 首页与文章 SEO、代码高亮、已审核评论、草稿私有预览、发布/继续编辑/历史版本恢复、无效表单校验、站点设置保存后刷新生效、未授权/跨站拒绝以及加密备份下载与校验。视觉回归另外实际执行了：悬停展开分组导航并点击、卡片悬停位移、侧栏搜索回车、滚动隐藏页头、切换暗色并刷新保持、移动端汉堡展开/收起、评论点击回复/取消/空表单错误态；后台逐页断言 224px 侧栏 + 1216px 主区、无公共页头/页脚样式泄漏及关键控件可点击。管理 API 检查还覆盖分类/标签、友链（含图片 URL 编解码）、导航分组/嵌套菜单、首页推荐、评论撤回/恢复/置顶/删除、昵称更新、改密后旧会话失效以及登出。环境没有 Chromium 时可用 `BROWSER_PATH` 指定本机 Chromium 内核可执行文件。未在本自动化内验证的项目包括真实 SMTP 投递、读者邮件验证码全链路和公网 HTTPS 反向代理；旧 MySQL 的直接只读导入已实测，从 `.sql` dump 离线转换的入口仍未实现。
