# SaveSlot for OpenClaw

[English](README.md)

把 [OpenClaw](https://openclaw.ai) 接到 [SaveSlot](https://saveslot.ai)：用户长期记录的开销、运动、预算、进度以及其他自己在追踪的东西，所有 Agent 共用一份，每个值都带来源和历史。在 OpenClaw、Claude、ChatGPT、Codex 或其他已连接的 Agent 里记下的内容，下一个 Agent 都能据此回答。

插件给 OpenClaw 加两样东西：

- SaveSlot MCP 服务器（`https://api.saveslot.ai/mcp`，streamable HTTP），用 OAuth 登录，不用复制 API Key；
- `saveslot` 技能，告诉 Agent 什么时候适合用 SaveSlot、什么时候读、什么时候先问再记。

这是 Fluxvita Corporation（SaveSlot 的运营方）做的社区插件，不是 OpenClaw 官方出品，也未经其背书。

## 安装

从本仓库的克隆安装（插件暂未上架 ClawHub）：

```sh
git clone https://github.com/fluxvita/saveslot-openclaw-plugin.git
openclaw plugins install ./saveslot-openclaw-plugin --force --accept-capabilities
```

本地路径不经过 ClawHub 审核，所以 OpenClaw 要求加 `--force`；插件会添加 MCP 服务器并申请对话访问权限，所以要加 `--accept-capabilities`。这个权限只是 OpenClaw 的提示词钩子要求的：插件用它在每轮对话的系统提示里加上技能的规则，不读取对话内容。装完重启 Gateway（`openclaw gateway restart`），正在运行的 Gateway 不会加载新插件。`openclaw plugins inspect saveslot` 能看到 `saveslot` MCP 服务器，`openclaw skills list` 里 `saveslot` 技能为 ready。

## 连接你的 SaveSlot

Gateway 运行时执行：

```sh
openclaw mcp login saveslot
```

它会打印一个登录地址。打开后登录 SaveSlot（没有账号可免费注册），选择允许 OpenClaw 做什么，页面提示已连接即可。下一轮对话就能用 SaveSlot，试试「这个月吃饭花了多少钱？」。主人也可以在私聊里直接让 Agent 连接 SaveSlot，会收到同样的登录链接。

如果浏览器在另一台设备上，跳回 `127.0.0.1` 失败，复制失败页面的完整地址，执行 `openclaw mcp login saveslot --callback-url '<地址>'`。

在 https://app.saveslot.ai 的 Agents 页面可以查看和撤销这个连接。

### 没有浏览器时：用令牌

无界面的 Gateway 可以改用令牌。用 SaveSlot 命令行签发：

```sh
npm install -g @fluxvita/saveslot
saveslot login --profile cloud
saveslot connect http --profile cloud --name OpenClaw
```

把打印出的令牌写进 OpenClaw 的 `.env`（`~/.openclaw/.env`），一行 `SAVESLOT_TOKEN=<令牌>`，再用带令牌的配置替换插件里的服务器：

```sh
openclaw mcp set saveslot '{"url":"https://api.saveslot.ai/mcp","transport":"streamable-http","headers":{"Authorization":"Bearer ${SAVESLOT_TOKEN}"}}'
```

`mcp.servers` 里与插件同名的条目会取代插件的服务器，技能保留。令牌可以读、记录和建表；只想让 OpenClaw 读，在 `connect` 命令后加 `--scope read`。

## Agent 会怎么用

- **读**：你问自己的数字、进度或过去，或者要基于这些数据做计划、总结时，读取你的记录。
- **记**：你让它记录或更正时照做。你顺口提到一条属于已有表的新数据时，它不先问，直接记下，并用一句话告诉你记了什么，你可以让它改或撤销。
- **群聊**：在群聊等别人也能看到回复的地方，只有你在那里要求时它才用 SaveSlot。
- **不记**：你只是在问、假设或闲聊的内容，以及它推断出来而你没说的内容，都不记。不做批量删除。

## 更新或卸载

```sh
git -C saveslot-openclaw-plugin pull
openclaw plugins install ./saveslot-openclaw-plugin --force --accept-capabilities
openclaw plugins uninstall saveslot
```

之后都要重启 Gateway。

## 排错

- **对话里没有 SaveSlot 工具**：服务器还没登录。Gateway 运行时执行 `openclaw mcp login saveslot`。登录前 OpenClaw 会先隐藏这个服务器的工具，不会让整轮对话失败。
- **`openclaw mcp login` 提示没有名为 saveslot 的服务器**：Gateway 没在运行，或是在装插件之前启动的。插件声明的服务器由运行中的 Gateway 解析，重启后再试。
- **调用报授权错误**：连接被撤销或已过期。先 `openclaw mcp logout saveslot`，再 `openclaw mcp login saveslot`。
- **插件加载了吗**：`openclaw plugins inspect saveslot` 显示 `Status: enabled` 和 `MCP servers: saveslot`。

## 要求

OpenClaw 2026.12.1 及以上；SaveSlot 账号（https://saveslot.ai）。

## 隐私

插件本身不存数据，也不主动发送任何东西。只有 Agent 调用 SaveSlot 工具时，OpenClaw 才会带着你登录得到的令牌请求 SaveSlot 服务器，令牌由 Gateway 保存。见 https://saveslot.ai/privacy。

## 开发

`npm run check` 跑 `test/` 下的单元测试：清单、`package.json` 的 `openclaw` 块、入口、技能措辞。Node 24（`.nvmrc`），没有依赖。CI 还会检查 PR 标题、签名（`git commit -s`，不加 AI 署名）并扫描密钥。

包没有构建步骤。MCP 服务器和技能在 `openclaw.plugin.json` 里声明。入口 `index.js` 只注册一个 `before_prompt_build` 钩子，把技能里从「When it fits」到「Connecting」之前的内容加进系统提示：OpenClaw 只给模型看一份截短的技能列表、由模型自己决定是否打开，测试中模型常常只凭工具返回作答。需要推给用户的改动要同时改 `package.json` 和 `openclaw.plugin.json` 的 `version`，并在 `CHANGELOG.md` 加一条。

发布到 ClawHub 前用 ClawHub CLI 检查：

```sh
npx clawhub package validate . --openclaw-version 2026.12.1
npx clawhub package publish . --dry-run
```

正式发布（`clawhub login`，再 `clawhub package publish .`）由维护者从公开仓库执行。

## 支持

support@saveslot.ai

## 许可证

Apache-2.0
