# Mojidoc CLI

[中文版](./README.zh.md) | [English](./README.md)

`mojidoc-cli` 是 [喵记多](https://miao.mojidoc.com) 官方命令行工具，同时面向用户和 AI Agent 设计，内置对 AI Agent 友好的**技能（Skill）**。
它可以管理空间（space）、笔记（document）和待办提醒（reminder），并始终输出结构化的 JSON，方便 AI Agent 和脚本可靠地消费。

## 安装

以下两种方式**任选其一**：

**方式一： 从 npm 安装（推荐）**

```bash
npm install -g @mojidoc/cli
```

**方式二：通过 curl | bash 安装**

```bash
curl -fsSL https://miao.mojidoc.com/cli/install.sh | bash
```

**验证安装：**

```bash
mojidoc-cli --version
```

支持平台：macOS 与 Linux（x64、arm64）、Windows（x64）。

## 配置

你需要从[开发者设置](https://miao.mojidoc.com/doc/developer)获取一个 `MOJIDOC_API_TOKEN`，以便 CLI 连接到你的喵记多空间。

| 变量                  | 是否必填 | 说明                                                   |
| ------------------- | ---- | ---------------------------------------------------- |
| `MOJIDOC_API_TOKEN` | 是    | OpenAPI 访问令牌。以 `Authorization: Bearer <token>` 形式发送。 |
| `MOJIDOC_API_BASE`  | 否    | OpenAPI 基础 URL。默认为生产环境 `https://miao.mojidoc.com`。   |

```bash
# 配置环境变量。
export MOJIDOC_API_TOKEN="u-xxxxxxxxxxxxxxxxxxxxxxxxxxxx"
# 或者将 token 持久化保存到本地。
mojidoc-cli login --token <your_token>
```

`login` 会将 token 写入 `~/.config/mojidoc/config.json`（Windows 上为 `%APPDATA%\mojidoc`）；运行 `mojidoc-cli logout` 可将其移除。

环境变量始终优先于该文件，因此该文件主要用于那些在生成 CLI 子进程时不会继承你 shell 环境的 Agent 运行时。

## 使用

```bash
# 查看帮助文档
mojidoc-cli --help

# 验证 token 与连通性
mojidoc-cli status

# 列出空间根文档
mojidoc-cli doc children

# 创建文档
mojidoc-cli doc create --title "Hello Mojidoc" --content "# hi"

# 创建提醒
mojidoc-cli remind create --title "A test remind from cli" --due-date 2026-08-10
```

完整的命令、参数和输出参考请见 [commands.md](skills/mojidoc-cli/references/commands.md)。

## Agent 技能（Skill）

CLI 内置了一个嵌入在二进制文件中的 Agent 技能（`SKILL.md` + `references/commands.md`）。

使用以下命令将其部署到你的 Agent 技能目录：

```bash
mojidoc-cli install-skills claude   # 或：codex / gemini / opencode / workbuddy / all
```

运行 `mojidoc-cli install-skills --help` 查看项目级和自定义路径选项。

也可以手动下载安装 [Skill](https://miao.mojidoc.com/cli/mojidoc-skills-latest.zip)。

## 输出

成功时，命令会在 stdout 上打印稳定的 JSON 信封并以 `0` 退出：

```json
{ "ok": true, "data": ... }
```

失败时，命令会打印错误信封（`{ "ok": false, "error": ... }`）并以非零码退出。

### 退出码

| 退出码 | 含义                   |
| --- | -------------------- |
| 0   | 成功                   |
| 1   | API / 业务错误           |
| 2   | 参数无效                 |
| 3   | 认证错误（例如缺失/无效的 token） |
| 4   | 网络错误                 |
| 5   | 内部错误                 |

## 许可证

MIT
