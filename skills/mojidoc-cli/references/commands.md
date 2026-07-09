# mojidoc-cli 命令参考

<!-- 本文件由 `go generate ./...` 从命令树自动生成，请勿手改。命令定义见 cmd/**，枚举见 internal/mojiapi。 -->

`*` = 必填。多值参数逗号分隔。未传的可选参数不会加入请求。枚举取值随对应参数就地标注。所有命令输出 `{ "ok": true, "data": ... }`。

## status（校验 Token 与连通性）

| 命令 | 参数 | 说明 | 输出 data |
|---|---|---|---|
| `status` | — | 校验 Token 与连通性 | { spaceId, scopes, status, name } |

## login（保存 API Token 到本地配置（供无法注入环境变量的 Agent 运行时使用））

| 命令 | 参数 | 说明 | 输出 data |
|---|---|---|---|
| `login` | `--token`* Mojidoc API Token（必填）<br>`--api-base` 可选，覆盖 API 基础地址（等价于 MOJIDOC_API_BASE）<br>`--no-verify`（开关） 跳过 status 校验，直接写入（离线/脚本场景） | 保存 API Token 到本地配置（供无法注入环境变量的 Agent 运行时使用） | { path, apiBase, tokenSaved, verified, status } |

## logout（删除本地保存的 API Token 配置）

| 命令 | 参数 | 说明 | 输出 data |
|---|---|---|---|
| `logout` | — | 删除本地保存的 API Token 配置 | { path, removed } |

## space（空间命令）

| 命令 | 参数 | 说明 | 输出 data |
|---|---|---|---|
| `space detail` | — | 查看空间详情 | 空间对象 |
| `space members` | — | 查看空间成员 | { list, total } |

## doc（文档命令）

| 命令 | 参数 | 说明 | 输出 data |
|---|---|---|---|
| `doc create` | `--title` 文档标题<br>`--content` 文档正文（Markdown）<br>`--parent-id` 父节点 ID；留空创建在空间根<br>`--tags`（多值） 标签，逗号分隔 | 创建文档 | — |
| `doc create-folder` | `--title` 文件夹标题<br>`--parent-id` 父节点 ID；留空创建在空间根<br>`--tags`（多值） 标签，逗号分隔 | 创建文件夹 | — |
| `doc children` | `--id` 节点 ID；留空表示空间根 | 列出子节点 | { list, total } |
| `doc content` | `--id`* 文档 ID（必填） | 读取文档内容 | { id, title, content } |
| `doc export` | `--id`* 文档 ID（必填）<br>`--format` 导出格式：markdown/html/pdf/word（默认 markdown）<br>`--output` 落盘路径；留空写到当前目录 mojidoc-<id>.<ext>（markdown/html 为 .zip，pdf/word 为 .pdf/.docx）。显式指定时扩展名请与格式匹配，markdown/html 用 .zip | 导出文档到本地文件 | { path, format, bytes } |
| `doc append` | `--id`* 文档 ID（必填）<br>`--content`* 追加的 Markdown 内容（必填） | 追加文档内容 | — |
| `doc replace` | `--id`* 文档 ID（必填）<br>`--content`* 覆盖用的 Markdown 内容（必填） | ⚠️ 整页覆盖文档内容 | — |
| `doc move` | `--id`* 文档 ID（必填）<br>`--parent-id` 目标父节点 ID；传空表示空间根 | 移动文档 | — |
| `doc trash` | `--id`* 文档 ID（必填） | 删除文档（移入回收站） | — |
| `doc recover` | `--id`* 文档 ID（必填） | 从回收站恢复 | — |
| `doc favorite` | `--id`* 文档 ID（必填） | 收藏文档 | — |
| `doc unfavorite` | `--id`* 文档 ID（必填） | 取消收藏 | — |
| `doc add-tags` | `--id`* 文档 ID（必填）<br>`--tags`*（多值） 标签，逗号分隔（必填） | 添加标签 | — |
| `doc remove-tags` | `--id`* 文档 ID（必填）<br>`--tags`*（多值） 标签，逗号分隔（必填） | 删除标签 | — |
| `doc replace-tags` | `--id`* 文档 ID（必填）<br>`--tags`（多值） 标签，逗号分隔；传空清空全部标签 | 替换标签 | — |
| `doc search` | `--query`* 检索关键词（必填）<br>`--mode` 检索模式：hybrid/keyword/vector（默认 hybrid）<br>`--page`（数字） 页码，从 1 开始<br>`--page-size`（数字） 每页数量，默认 50，上限 100 | 检索文档 | { list, total } |
| `doc search-by-tags` | `--tags`*（多值） 标签，逗号分隔（必填，至少 1 项）<br>`--page`（数字） 页码，从 1 开始<br>`--page-size`（数字） 每页数量，默认 50，上限 100 | 按标签检索文档 | { list, total } |
| `doc upload` | `--file`* 本地文件路径（必填） | 一条龙上传本地文件为在线文件 | { id } |
| `doc import` | `--file`* 本地文件路径（必填）<br>`--parent-id` 父节点 ID；留空创建在空间根<br>`--async`（开关） 只提交导入任务并立即返回，不等待完成（之后用 doc import-status --id <文档 ID> 查询） | 一条龙导入本地文件为在线笔记 | { id, status, progress?, error? }（id 为文档 ID；--async 时仅 { id, status }） |
| `doc import-status` | `--id`* 文档 ID（doc import 返回的 id，必填） | 查询导入进度 | { id, status, progress?, error? } |
| `doc download-url` | `--id`* 文件文档 ID（必填） | 获取文件下载地址 | { url } |

## remind（待办提醒命令）

| 命令 | 参数 | 说明 | 输出 data |
|---|---|---|---|
| `remind list` | `--page`（数字） 页码，从 1 开始<br>`--page-size`（数字） 每页数量，默认 50，上限 100<br>`--status` 状态：pending/completed<br>`--keywords` 关键词<br>`--due-start` 到期起始日 YYYY-MM-DD<br>`--due-end` 到期截止日 YYYY-MM-DD<br>`--sort-by` 排序字段：reminder_time/created_at<br>`--sort-order` 排序方向：ASC/DESC/RECENT | 列出待办 | { list, total, stats } |
| `remind detail` | `--id`* 待办 ID（必填） | 查看待办详情 | 待办对象 |
| `remind create` | `--title`* 标题<br>`--due-date` 到期日期 YYYY-MM-DD<br>`--due-time` 到期时间 HH:mm:ss<br>`--cycle` 重复周期：everyDay/everyWeek/everyMonth/everyWorkday/everyYear<br>`--reminder-advance`（数字） 提前提醒秒数<br>`--assignee-id` 负责人 ID（待办指派给谁）<br>`--tags`（多值） 标签，逗号分隔 | 创建待办 | 待办对象 |
| `remind update` | `--id`* 待办 ID（必填）<br>`--title` 标题<br>`--due-date` 到期日期 YYYY-MM-DD<br>`--due-time` 到期时间 HH:mm:ss<br>`--cycle` 重复周期：everyDay/everyWeek/everyMonth/everyWorkday/everyYear<br>`--reminder-advance`（数字） 提前提醒秒数<br>`--assignee-id` 负责人 ID（待办指派给谁）<br>`--tags`（多值） 标签，逗号分隔<br>`--status` 状态：pending/completed | 更新待办 | 待办对象 |
| `remind complete` | `--id`* 待办 ID（必填） | 标记待办完成 | — |
| `remind delete` | `--id`* 待办 ID（必填） | ⚠️ 删除待办 | — |
| `remind search` | `--keywords` 关键词<br>`--status` 状态：pending/completed/all<br>`--due-start` 到期起始日 YYYY-MM-DD<br>`--due-end` 到期截止日 YYYY-MM-DD<br>`--assignee-ids`（多值） 负责人 ID 列表，逗号分隔（按指派对象筛选）<br>`--tags`（多值） 标签，逗号分隔<br>`--page`（数字） 页码，从 1 开始<br>`--page-size`（数字） 每页数量，默认 50，上限 100<br>`--sort-by` 排序字段：reminder_time/created_at<br>`--sort-order` 排序方向：ASC/DESC/RECENT | 搜索待办 | { list, total, stats } |

## install-skills（安装 mojidoc skills 到本地 Agent 目录）

| 命令 | 参数 | 说明 | 输出 data |
|---|---|---|---|
| `install-skills` | `--project`（开关） 安装到项目级 ./.<agent>/skills/（默认全局）<br>`--dir` 安装到自定义目录 <path>/mojidoc-cli/（与 agent/--project 互斥） | 安装 mojidoc skills 到本地 Agent 目录 | { version, installed: [{ agent, scope, action, path, files, bytes }] } |

## 错误处理

`{ "ok": false, "error": { type, subtype, code, message, hint, detail } }`。退出码：0 成功 / 1 业务失败 / 2 参数非法 / 3 鉴权 / 4 网络 / 5 内部。
