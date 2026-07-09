# Mojidoc CLI

[中文版](./README.zh.md) | [English](./README.md)

`mojidoc-cli` is the official [Mojidoc](https://miao.mojidoc.com) CLI, designed for both humans and AI agents, with built-in agent-friendly **skills**.
It manages spaces, documents, and reminders, and always emits structured JSON so agents and scripts can consume it reliably.

## Install

Choose **one** of the following methods:

**Option 1 — From npm (recommended)**

```bash
npm install -g @mojidoc/cli
```

**Option 2 — By curl | bash**

```bash
curl -fsSL https://miao.mojidoc.com/cli/install.sh | bash
```

**Verify the installation:**

```bash
mojidoc-cli --version
```

Supported platforms: macOS and Linux (x64, arm64), Windows (x64).

## Configuration

You need to obtain a `MOJIDOC_API_TOKEN` from the [developer settings](https://miao.mojidoc.com/doc/developer) so the CLI can connect to your Mojidoc workspace.

| Variable            | Required | Description                                                          |
| ------------------- | -------- | -------------------------------------------------------------------- |
| `MOJIDOC_API_TOKEN` | Yes      | OpenAPI access token. Sent as `Authorization: Bearer <token>`.       |
| `MOJIDOC_API_BASE`  | No       | OpenAPI base URL. Defaults to production `https://miao.mojidoc.com`. |

```bash
# Configure environment variables.
export MOJIDOC_API_TOKEN="u-xxxxxxxxxxxxxxxxxxxxxxxxxxxx"
# OR persist the token locally.
mojidoc-cli login --token <your_token>
```

`login` writes the token to `~/.config/mojidoc/config.json` (`%APPDATA%\mojidoc` on Windows,); run `mojidoc-cli logout` to remove it. 

Environment variables always take precedence over this file, so it exists mainly for agent runtimes that spawn the CLI without inheriting your shell environment.

## Usage

```bash
# View help docs
mojidoc-cli --help

# Verify the token and connectivity
mojidoc-cli status

# List space root documents
mojidoc-cli doc children

# Create a document
mojidoc-cli doc create --title "Hello Mojidoc" --content "# hi"

# Create a reminder
mojidoc-cli remind create --title "A test remind from cli" --due-date 2026-08-10
```

See [commands.md](skills/mojidoc-cli/references/commands.md) for the full command, flag, and output reference.

## Agent Skill

The CLI ships with an Agent Skill (`SKILL.md` + `references/commands.md`) embedded in the binary. 

Deploy it into your agent's skills directory with:

```bash
mojidoc-cli install-skills claude   # or: codex / gemini / opencode / workbuddy / all
```

Run `mojidoc-cli install-skills --help` for project-level and custom-path options.

You can also download and install it manually.  [Skill](https://miao.mojidoc.com/cli/mojidoc-skills-latest.zip)

## Output

On success, commands print a stable JSON envelope on stdout and exit `0`:

```json
{ "ok": true, "data": ... }
```

On failure, commands print an error envelope (`{ "ok": false, "error": ... }`) and exit with a non-zero code.

### Exit codes

| Code | Meaning                                           |
| ---- | ------------------------------------------------- |
| 0    | Success                                           |
| 1    | API / business error                              |
| 2    | Invalid arguments                                 |
| 3    | Authentication error (e.g. missing/invalid token) |
| 4    | Network error                                     |
| 5    | Internal error                                    |

## License

MIT
