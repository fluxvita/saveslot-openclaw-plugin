# SaveSlot for OpenClaw

[English](README.md)

把 [OpenClaw](https://openclaw.ai) 接到 [SaveSlot](https://saveslot.ai)：用户长期记录的开销、运动、预算、进度以及其他自己在追踪的东西，所有 Agent 共用一份，每个值都带来源和历史。在 OpenClaw、Claude、ChatGPT、Codex 或其他已连接的 Agent 里记下的内容，下一个 Agent 都能据此回答。

用平常说话的方式问自己的数字和进度、根据自己的数据做回顾和计划、记下做过的事、开始记录一类新的事。

## 能做什么

- 问自己的记录：「这个月吃饭花了多少？」「我上次跑步是哪天？」
- 根据记录做回顾或计划：对照预算的月度开销回顾、根据上个月训练排的训练计划。
- 说一句发生了什么，就能记下、更正或撤销一条记录。
- 开始记录新的事：你说要记，Agent 就建好表和字段（有合适的 SaveSlot 官方指南就照着建），再告诉你建了什么。
- 接入你在 SaveSlot 账号里连接的应用和设备的数据（数据源）：Agent 把它们的表加进合适的 slot，也会推荐值得连接的数据源。
- 回看：谁改了某条记录、改之前是什么，某一天记录当时的样子，上次看过之后改了什么，你说过关于某件事的什么话。
- 把从别的工具或服务拿到的记录导入表里，调整 slot 的结构，查看等你决定的事项。

示例提问：

- 「这个月在外面吃饭花了多少？和上个月比呢？」
- 「今天深蹲 5×5，80 公斤。」
- 「给我做个这周的训练回顾。」
- 「我想开始记血压。」
- 「昨天午饭记的 38 不对，是 42。」
- 「我连上了手机的健康数据。」
- 「上周以来我的预算改了什么？」

## 插件加了什么

- SaveSlot MCP 服务器（`https://api.saveslot.ai/mcp`，streamable HTTP），用 OAuth 登录，不用复制 API Key；
- `saveslot` 技能，告诉 Agent 什么时候适合用 SaveSlot、什么时候读、什么时候记；
- `start-tracking` 技能，你要记一类新的事时帮你建好；`progress-review` 技能，根据你的记录做回顾或计划，只读不改。

需要一个 SaveSlot 账号，登录时可在 https://saveslot.ai 免费注册。

这是 FluxVita Corporation（SaveSlot 的运营方）做的社区插件，不是 OpenClaw 官方出品，也未经其背书。

## 安装

```sh
openclaw plugins install clawhub:@fluxvita/saveslot-openclaw-plugin
```

安装前 OpenClaw 会列出插件要的权限：`saveslot` MCP 服务器和对话访问（见[权限](#权限)），确认后安装。装完重启 Gateway（`openclaw gateway restart`），正在运行的 Gateway 不会加载新插件。`openclaw plugins inspect saveslot` 能看到 `saveslot` MCP 服务器，`openclaw skills list` 里 `saveslot`、`start-tracking`、`progress-review` 三个技能为 ready。

## 权限

安装时插件申请两样东西。

- **`saveslot` MCP 服务器**：`https://api.saveslot.ai/mcp`，Streamable HTTP，OAuth 登录。只有 Agent 用到 SaveSlot 工具时才会调用。
- **对话访问**：OpenClaw 要求所有往系统提示里加内容的插件申请这个权限，本插件也只用在这件事上：
  1. **加的是什么**：每轮由 [`index.js`](index.js) 加入随包附带的固定文字，即 `saveslot` 技能从「When it fits」到「Connecting」之前的部分（什么时候适合用、读和回看、记、删除和撤销、调整 slot、来自已连接应用和设备的数据、等你决定的事项、只能你本人做的事、别人能看到的对话），以及 `start-tracking`、`progress-review` 两个技能的步骤和输出，不含工具清单和示例。不联网获取，也不随对话变化。
  2. **为什么要加**：OpenClaw 只给模型看每个技能的名字和截短的描述，由模型自己决定是否打开。测试中模型常常只凭工具返回作答，没用上「记什么、不删什么」的规则。SaveSlot 服务器自己的规则也补不上：OpenClaw 把它随工具一起传给模型，截到 2000 个字符，八条规则只剩前两条，其余的由技能用自己的话补上。
  3. **不做什么**：这个钩子不读取、不保存、不发送对话内容。插件的全部代码就是 `index.js`，没有依赖。
  4. **怎么关**：`openclaw config set plugins.entries.saveslot.hooks.allowPromptModification false`，不用重启即生效。技能和 SaveSlot 工具照常可用，只是规则不再每轮加入。

## 连接你的 SaveSlot

Gateway 运行时执行：

```sh
openclaw mcp login saveslot
```

它会打印一个登录地址。打开后登录 SaveSlot（没有账号可免费注册），勾选允许 OpenClaw 做什么，页面提示已连接即可。页面列出五项权限：读取和记录是技能需要的；**新建 slot** 让 Agent 在你要记一类新的事时建好；**删除记录** 让它在你看过预览并同意后执行删除；**实时看板和报告** 这个版本用不到。不想给的取消勾选。下一轮对话就能用 SaveSlot，试试「这个月吃饭花了多少钱？」。主人也可以在私聊里直接让 Agent 连接 SaveSlot，会收到同样的登录链接。

如果浏览器在另一台设备上，跳回 `127.0.0.1` 失败，复制失败页面的完整地址，执行 `openclaw mcp login saveslot --callback-url '<地址>'`。

在 https://app.saveslot.ai 的 My agents 页面可以查看和撤销这个连接。

### 可选：无界面 Gateway 用令牌

没有浏览器的 Gateway 可以改用令牌。用 SaveSlot 命令行签发：

```sh
npm install -g @fluxvita/saveslot
saveslot login --profile cloud
saveslot connect http --profile cloud --name OpenClaw
```

把打印出的令牌写进 OpenClaw 的 `.env`（`~/.openclaw/.env`），一行 `SAVESLOT_TOKEN=<令牌>`，再用带令牌的配置替换插件里的服务器：

```sh
openclaw mcp set saveslot '{"url":"https://api.saveslot.ai/mcp","transport":"streamable-http","headers":{"Authorization":"Bearer ${SAVESLOT_TOKEN}"}}'
```

`mcp.servers` 里与插件同名的条目会取代插件的服务器，技能保留。令牌可以读、记录和新建 slot，不能删除记录，也不能做看板。只想让 OpenClaw 读，在 `connect` 命令后加 `--scope read`。

连接撤销后名字仍被占用。要重新签发令牌，换一个名字（例如 `--name "OpenClaw 2"`）；`saveslot connection list` 能看到已用的名字。

## Agent 会怎么用

- **读**：你问自己的数字、进度或过去，或者要基于这些数据做计划、总结时，读取你的记录。
- **记**：你让它记录或更正时照做。你顺口提到一条属于已有表的新数据时，它不先问，直接记下，并用一句话告诉你记了什么，你可以让它改或撤销。
- **群聊**：在群聊等别人也能看到回复的地方，只有你在那里要求时它才用 SaveSlot。
- **不记**：你只是在问、假设或闲聊的内容，它推断出来而你没说的内容，以及密码、卡号等凭据，都不记。
- **建 slot**：你说要记一类新的事，它就直接建好，再告诉你有哪些表、字段和单位，你可以让它改。拿不准你是不是要建时才先问。
- **接数据源**：把已连接数据源的表一次全部加进合适的 slot，再告诉你加了什么；分不清该放哪个 slot 时才先问。这些关联表它只读不写。
- **改 slot**：照你说的调整 slot 的结构，再告诉你改了什么。它自己想改的、要删掉有记录的表的，先问你，并说明是哪张表、有多少条记录。
- **留给你本人**：签发或吊销连接、slot 的策略、删除 slot、导出导入、只能你本人确认的事项，它会说明这些要你自己做，有确认链接的事项把链接给你。
- **删**：你点名的记录（「把昨天那条 38 删掉」）点名就算确认，不会再列清单让你点 OK。你指出的某次改动可以撤回；要它忘掉你说过的话，它先给你看会删掉什么，你同意了才删。没有批量删除。

你的记录保存在 SaveSlot 的托管服务里，每个值都带历史和原话。在 https://app.saveslot.ai 可以查看、删除记录或注销账号；数据存在哪里、备份保留多久见[隐私政策](https://saveslot.ai/privacy)。

## 更新或卸载

```sh
openclaw plugins update saveslot
openclaw plugins uninstall saveslot
```

之后都要重启 Gateway。

## 排错

- **对话里没有 SaveSlot 工具**：服务器还没登录。Gateway 运行时执行 `openclaw mcp login saveslot`。登录前 OpenClaw 会先隐藏这个服务器的工具，不会让整轮对话失败。
- **`openclaw mcp login` 提示没有名为 saveslot 的服务器**：Gateway 没在运行，或是在装插件之前启动的。插件声明的服务器由运行中的 Gateway 解析，重启后再试。
- **调用报「unknown tool」**：插件版本低于 0.5.0，用的还是 saveslot 0.5 之前的工具名。执行 `openclaw plugins update saveslot`，再重启 Gateway。
- **调用报授权错误**：连接被撤销或已过期。先 `openclaw mcp logout saveslot`，再 `openclaw mcp login saveslot`。
- **插件加载了吗**：`openclaw plugins inspect saveslot` 显示 `Status: enabled` 和 `MCP servers: saveslot`。

## 要求

OpenClaw 2026.12.1 及以上；SaveSlot 账号（https://saveslot.ai）。这个版本需要 saveslot 0.5 或更新，托管服务已是 0.5。

## 隐私

插件本身不存数据，也不主动发送任何东西。只有 Agent 调用 SaveSlot 工具时，OpenClaw 才会带着你登录得到的令牌请求 SaveSlot 服务器，令牌由 Gateway 保存。

- 隐私政策：https://saveslot.ai/privacy
- 服务条款：https://saveslot.ai/terms

## 开发

想试改动中的版本，从克隆安装。本地路径不经过 ClawHub 审核，所以 OpenClaw 要求加 `--force`：

```sh
git clone https://github.com/fluxvita/saveslot-openclaw-plugin.git
openclaw plugins install ./saveslot-openclaw-plugin --force --accept-capabilities
```

`npm run check` 跑 `test/` 下的单元测试：清单、`package.json` 的 `openclaw` 块、入口、技能措辞，技能里写到的每个工具都在 saveslot 0.5 的工具列表里，以及 saveslot 0.5 列出的每个工具都在技能里出现（或在测试里写明不需要的原因）。Node 24（`.nvmrc`），没有依赖。CI 还会检查 PR 标题、签名（`git commit -s`，不加 AI 署名）并扫描密钥。

包没有构建步骤。MCP 服务器和技能在 `openclaw.plugin.json` 里声明。入口 `index.js` 只注册一个 `before_prompt_build` 钩子，把技能内容加进系统提示（`saveslot` 技能从「When it fits」到「Connecting」之前，另两个技能到工具清单之前）：OpenClaw 只给模型看一份截短的技能列表、由模型自己决定是否打开，测试中模型常常只凭工具返回作答。需要推给用户的改动要同时改 `package.json` 和 `openclaw.plugin.json` 的 `version`，并在 `CHANGELOG.md` 加一条。

发布到 ClawHub 前用 ClawHub CLI 检查：

```sh
npx clawhub package validate . --openclaw-version 2026.12.1
npx clawhub package publish . --dry-run
```

正式发布（`clawhub login`，再 `clawhub package publish .`）由维护者从公开仓库执行。`assets/icon.png` 是目录里的图标，清单里的 `recommendedPrompts` 是插件页上的示例提问。

## 支持

support@saveslot.ai ，或 https://saveslot.ai/support 。

## 许可证

Apache-2.0
