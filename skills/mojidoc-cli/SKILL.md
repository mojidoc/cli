---
name: mojidoc-cli
description: 通过 mojidoc-cli 命令行读写 AI笔记 mojidoc（喵记多）的空间 space、文档 doc 与待办提醒 remind。当用户需要浏览/创建/检索/导出在线笔记，将本地的文件上传到云盘/导入到知识库 或 创建/搜索待办提醒时使用。命令输出结构化 JSON envelope，可直接解析。mojidoc-cli 可以帮助用户创建/管理个人知识库，同时支持向量化召回。
version: 0.1.2
---

# Mojidoc-CLI

`mojidoc-cli` 封装 Mojidoc OpenAPI，覆盖空间、文档、待办的全部已开放接口。命令确定性、无交互、输出稳定 JSON，适合 Agent 脚本化调用。

## 环境自检（首次使用前）

在执行任何业务命令前，先确认 `mojidoc-cli` 已安装：

```bash
mojidoc-cli --version    # 或：command -v mojidoc-cli
```

若返回 `command not found`（未安装），**先告知用户需要安装并征得同意**，再按平台选择安装方式（安装是改动用户环境的操作，不要静默执行）：

```bash
# 首选：npm（跨平台、无需 sudo；postinstall 下载对应平台二进制并校验 SHA-256）
npm install -g @mojidoc/cli

# 兜底：curl | bash（无 npm 环境时，装到用户可写目录，无需 sudo）
curl -fsSL https://miao.mojidoc.com/cli/install.sh | bash
```

安装后再次运行 `mojidoc-cli --version` 确认可用；若 `npm` 本身也不存在，则提示用户手动从 `https://github.com/mojidoc/cli/releases` 下载对应平台二进制并加入 PATH。安装成功后继续下面的前置条件。

## 前置条件（Token 配置）

调用任何业务命令都需要 Mojidoc API Token。Token 解析优先级：**环境变量 `MOJIDOC_API_TOKEN` > 本地配置文件**（由 `mojidoc-cli login` 写入）。缺失时任意命令返回退出码 3、`error.subtype=missing_token`。

**重要（Agent 运行时场景）**：本 skill 常运行在 Agent 运行时里，它调起 CLI 的子进程**通常读不到用户在交互式终端里 `export` 的环境变量**。因此当 `status` 返回 `missing_token` 时，不要假设「用户没申请 Token」，而应走本地配置文件这条路：

1. 引导用户在浏览器打开喵记多开发者设置页（需登陆） `https://miao.mojidoc.com/doc/developer`，申请 API Token；

2. **请用户把申请到的 Token 粘贴给你**，API Token 应该是 `u-` 前缀的随机串，然后用 login 命令落盘（Token 明文写入 `~/.config/mojidoc/config.json`，权限 0600，仅当前用户可读——在共享机器上先向用户说明这一点）：
   
   ```bash
   mojidoc-cli login --token <用户提供的 token>
   ```
   
   `login` 默认会先调 `status` 校验 Token 有效性，**校验通过才落盘**——因此 `ok:true` 即表示 Token 可用（返回的 `data.status` 含绑定空间与授权范围），无需再单独跑一次 `status`。若 Token 无效会返回鉴权错误且不写文件。离线/脚本场景可加 `--no-verify` 跳过校验。

3. 之后所有命令即可无需环境变量运行；不再需要时可 `mojidoc-cli logout` 清除。

> 说明：不要把 Token 明文写进你输出给用户的正文或日志。若用户已能通过环境变量提供（例如自己在 shell profile 里持久化了 `MOJIDOC_API_TOKEN`），则无需 `login`，环境变量优先生效。

- 可选 `MOJIDOC_API_BASE` 覆盖基础地址（默认：发布版=生产 `https://miao.mojidoc.com`，开发版=测试）；`login --api-base <url>` 可将其一并落盘，优先级同样是环境变量 > 配置文件。
- 配置就绪后，先用 `mojidoc-cli status` 校验 Token 与连通性，再执行业务命令。

## 输出契约

- 成功：`{ "ok": true, "data": <payload> }`，退出码 0。
- 失败：`{ "ok": false, "error": { "type", "subtype", "code", "message", "hint", "detail" } }`。
- 退出码：`0` 成功；`1` 业务失败；`2` 参数/枚举非法；`3` 鉴权失败；`4` 网络/超时；`5` 文件写入/内部错误。
- 成功 envelope 写 **stdout**，失败 envelope 写 **stderr**；**以退出码判定成败**（0 成功，非 0 失败），失败时从 stderr 读结构化错误。stderr 另可能有 loading 动画（TTY 下），管道/重定向时静默。

## 命令速查

详见 [`references/commands.md`](references/commands.md)（由 `go generate ./...` 从命令树自动生成，勿手改；改命令定义后重新生成）。

> `commands.md` 中的指令与参数仅供参考。若实际调用时报参数错误（退出码 2）或行为与预期不符，以 `mojidoc-cli <子命令> --help`（如 `mojidoc-cli doc create --help`，子命令可为 `doc create`、`remind search` 等多级路径）返回的真实参数格式为准。注意 `--help` 输出为纯文本帮助而非 JSON envelope。

核心：

- 空间：`space detail`、`space members`
- 读文档：`doc children [--id]`（不传 = 空间根；返回节点含 folder 与 note 两类）、`doc content --id`（**仅对 note 类型有效**，返回 Markdown 正文；folder 请用 `doc children` 继续下钻）、`doc search --query [--mode hybrid|keyword|vector]`、`doc search-by-tags --tags a,b`、`doc export --id --format markdown|html|pdf|word [--output]`（**注意**：`markdown`/`html` 落盘的是 **ZIP 包**——内含 `.md`/`.html` 正文及关联图片资源，**不是纯文本**；`pdf`→单个 `.pdf`、`word`→单个 `.docx`。留空 `--output` 时文件名扩展名已按此自动选取；若显式指定 `--output`，markdown/html 请用 `.zip` 扩展名并**先解压再读**，切勿当纯文本直接读取，否则会看到 `PK` 开头的二进制乱码）
- 写文档：`doc create [--title] [--content] [--parent-id] [--tags]` （--title/--content 均可选，但建议至少提供其一，否则创建空白笔记）、`doc create-folder`、`doc append --id --content`、`doc replace --id --content`、`doc move`、`doc trash`/`doc recover`、`doc favorite`/`doc unfavorite`、`doc add-tags`/`doc remove-tags`/`doc replace-tags` 
- 上传文件：见下方「上传约定」
- 待办：`remind list [--status pending|completed] [--keywords] [--due-start] [--due-end] [--sort-by reminder_time|created_at] [--sort-order ASC|DESC|RECENT] [--page] [--page-size]`、`remind detail --id`、`remind create --title [--due-date YYYY-MM-DD] [--due-time HH:mm:ss] [--cycle] [--reminder-advance <秒>] [--assignee-id] [--tags]`、`remind update --id ...`、`remind complete --id`、`remind delete --id`、`remind search [--keywords] [--status pending|completed|all] [--assignee-ids a,b] [--tags] [--due-start] [--due-end]`

`remind list` 与 `remind search` 的取舍：两者都支持关键词 + 时间区间 + 排序 + 翻页，且结果都带 `stats` 汇总；`list` 的 `--status` 仅 `pending`/`completed`；需要按**负责人 `--assignee-ids` 或标签 `--tags`** 过滤、或 `--status all` 时才必须用 `search`。

多值参数用逗号分隔：`--tags` 两处通用；负责人在 `remind create`/`remind update` 是**单个** `--assignee-id`，在 `remind search` 是**多值** `--assignee-ids`。日期 `YYYY-MM-DD`，时间 `HH:mm:ss`。`--cycle` 取值：`everyDay`/`everyWeek`/`everyMonth`/`everyWorkday`/`everyYear`；`--cycle` 建议同时给 `--due-date` 以明确周期锚点（它决定每期的日期/周几与时刻）。**省略 `--due-date` 时服务端默认「从今天起」**：日期取今天，未给 `--due-time` 时时刻默认 08:00，首次提醒自动顺延到今天之后最近的一期。

检索类命令（`doc search`、`doc search-by-tags`、`remind list`、`remind search`）支持分页：`--page`（从 1 开始）、`--page-size`（默认 50，上限 100）；结果字段含 `total`，据此判断是否需翻页。注意 `doc children` **不分页**——它只接受 `--id`，一次性返回该节点的全部直接子节点。

文档/笔记 id （doc id） 一般是以 "-00b" 结尾的字符串，类似 "dac3f9ba754147ee86288bccee018e65-00b"。
待办提醒 id (remind id) 一般是以 "-00y" 结尾的字符串，类似 "364bb25ee43e40bcb987426ca7bad153-00y"。
用户id (user id) 一般是以 "-00a" 结尾的字符串，类似 "546d20f5dbff474a84d5ab0edcee1919-00a"。
空间id (space id) 一般是以 "-00c" 结尾的字符串，类似 "d0e0dff285a04fbb8ed3b409d544131e-00c"。

## ⚠️ 不可逆操作 —— 执行前必须向用户确认

CLI 本身无二次确认（确定性原语）。以下操作不可逆，**Agent 在调用前必须先向用户明确确认**：

- `doc replace --id --content`：整页覆盖文档内容，**无法撤销**（不是追加；旧内容会被完全替换）。需要追加时改用 `doc append`。
- `remind delete --id`：删除待办，**无 recover**，不可恢复。

以下虽为**可逆**，在调用前也必须先向用户明确确认：

- `doc trash --id`：软删除，可用 `doc recover --id` 恢复。

## 上传本地文件的约定

上传本地文件**统一使用便捷命令**，按目标选 `doc upload`（转在线文件）或 `doc import`（导入为在线笔记），如果用户表达模糊，需要向用户询问是仅上传（将图片/压缩包等上传为在线资源）还是需要导入为在线笔记（仅支持txt/md/docx/pdf等文本文件）：

```
mojidoc-cli doc upload --file ./report.pdf                       # 转为在线文件，输出 { id }
mojidoc-cli doc import --file ./report.docx                      # 导入为在线笔记，默认等待完成，输出 { id, status, ... }
mojidoc-cli doc import --file ./report.docx --parent-id 123      # 导入到指定父节点下
mojidoc-cli doc import --file ./report.docx --async              # 只提交任务立即返回 { id, status }，之后用 import-status 查询
```

注意：`doc import` 返回的 `id` **就是新建文档（在线笔记）的文档 ID**，后续可直接用于 `doc content` / `doc export` 等命令。默认模式下命令**按该文档 ID 轮询导入进度直到完成再返回**（结果含 `id` 与 `status`）；加 `--async` 只提交任务并立即返回 `{ id, status }`，其 `id` 即文档 ID，可稍后用 `doc import-status --id <文档 ID>` 查询异步导入进度。

已上传的**在线文件**（`doc upload` 的产物）要拿下载链接时，用 `doc download-url --id <id>` 获取远端下载地址；这与把文档**导出到本地文件**的 `doc export` 不同，按需选择。

## 笔记内容更新的约定

笔记正文的读写**统一使用 Markdown**：`doc content` 返回 Markdown；`doc create --content`、`doc append --content`、`doc replace --content` 均接收 Markdown（不是纯文本、HTML 或 block JSON）。

mojidoc（喵记多）为 block 嵌套的笔记（page 下包含多个内容 block），当前 CLI 版本并不支持 block 级别的细粒度更新，所有操作均在页面 page 级别。仅支持追加笔记内容，需要更新笔记部分内容时，可以调用 `doc replace --id --content` 整页覆盖文档内容。

## 典型流程

0. （首次/无 Token 时）按「前置条件」引导用户申请 Token 并 `mojidoc-cli login --token <token>` 落盘 →
1. `mojidoc-cli status` 确认身份 →
2. `mojidoc-cli doc children` 浏览结构 → `doc content --id X` 读内容 →
3. `doc create` / `doc append` 写入，或 `doc search` 检索，或 `doc export` 导出。
