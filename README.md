# SaveSlot for OpenClaw

[中文](README.zh-CN.md)

Connects [OpenClaw](https://openclaw.ai) to [SaveSlot](https://saveslot.ai): the user's long-term record of spending, workouts, budgets, progress and anything else they track, shared by every agent they use, each value with its sources and history. What you record from OpenClaw, Claude, ChatGPT, Codex or any other connected agent, the next one can answer from.

Ask about your own numbers and progress, get reviews and plans built on your own data, record what you did, and start tracking something new, all in plain language.

## What you can do

- Ask about your own records: "what did I spend on food this month?", "when did I last run?".
- Get a review or a plan built on them: a monthly spending review against your budget, a training plan from last month's workouts.
- Record, correct or undo entries by saying what happened.
- Start tracking something new: ask, and the agent sets up the tables and fields, from one of SaveSlot's guides where one fits, then tells you what it created.
- Bring in data from apps and devices you connect to your SaveSlot account (data sources): the agent adds their tables to the slot they fit, and suggests sources worth connecting.
- Look back: who changed a record and what it was before, how your records looked on a past day, what changed since you last looked, and what you said about something.
- Bring records from another tool or service into a table, change how a slot is organized, and review what waits for your decision.

Example prompts:

- "How much did I spend on eating out this month, and how does that compare with last month?"
- "Did 5×5 squats at 80 kg today."
- "Give me a weekly review of my training."
- "I want to start tracking my blood pressure."
- "The 38 for lunch yesterday was wrong, it was 42."
- "I've connected my phone's health data."
- "What changed in my budget since last week?"

## What the plugin adds

- the SaveSlot MCP server (`https://api.saveslot.ai/mcp`, streamable HTTP), signed in with OAuth: no API key to copy;
- a `saveslot` skill that tells the agent when SaveSlot fits, when to read, and when to record;
- a `start-tracking` skill that sets up a new kind of record when you ask for one, and a `progress-review` skill that builds a review or plan on your records, only reading.

You need a SaveSlot account: create one free at https://saveslot.ai when you sign in.

This is a community plugin by FluxVita Corporation, which runs SaveSlot. It is not made or endorsed by the OpenClaw project.

## Install

```sh
openclaw plugins install clawhub:@fluxvita/saveslot-openclaw-plugin
```

OpenClaw shows the plugin's permissions before it installs: the `saveslot` MCP server and conversation access (see [Permissions](#permissions)). Approve them to install. Restart the Gateway afterwards (`openclaw gateway restart`): a running one keeps its plugin set. `openclaw plugins inspect saveslot` lists the `saveslot` MCP server; `openclaw skills list` shows the `saveslot`, `start-tracking` and `progress-review` skills as ready.

## Permissions

The plugin asks for two things when you install it.

- **The `saveslot` MCP server**, `https://api.saveslot.ai/mcp`, over Streamable HTTP with an OAuth sign-in. The agent calls it only when it uses a SaveSlot tool.
- **Conversation access.** OpenClaw requires it of any plugin that adds to the system prompt, and that is all this plugin uses it for:
  1. **What is added.** On every turn, [`index.js`](index.js) adds fixed text that ships in this package: the `saveslot` skill from "When it fits" to before "Connecting" (when SaveSlot fits, reading and looking back, recording, removing and undoing, changing a slot, data from connected apps and devices, items waiting for you, what only you do, conversations others can see), and the steps and output of the `start-tracking` and `progress-review` skills, without their tool lists and examples. Nothing is fetched from the network, and the text does not change with the conversation.
  2. **Why.** OpenClaw shows the model only each skill's name and a shortened description, and leaves opening it to the model. In tests the model often answered from tool results alone, without the rules on what to record and what not to delete. The SaveSlot server's own rules do not fill the gap: OpenClaw passes them on with the tools, cut at 2,000 characters, after the second of eight; the skill says the rest in its own words.
  3. **What it does not do.** The hook does not read, store or send the conversation. `index.js` is the whole of the plugin's code, with no dependencies.
  4. **How to turn it off.** `openclaw config set plugins.entries.saveslot.hooks.allowPromptModification false`; it takes effect without a restart. The skills and the SaveSlot tools keep working; the rules are no longer added on every turn.

## Connect your SaveSlot

With the Gateway running:

```sh
openclaw mcp login saveslot
```

It prints a sign-in address. Open it, sign in to SaveSlot (or create a free account) and tick what OpenClaw may do; the page then says you are connected. The page lists five permissions: read and record are what the skills need; **create slots** lets the agent set up a new kind of record when you ask; **delete records** lets it carry out a deletion you agreed to after seeing its preview; **live boards and reports** are not used by this version. Untick what you will not give. The next agent turn can use SaveSlot: try "what did I spend on food this month?". The owner can also ask the agent to connect SaveSlot in a direct chat and get the same link there.

If the browser runs on another device and the redirect to `127.0.0.1` fails, copy the whole failed address and run `openclaw mcp login saveslot --callback-url '<address>'`.

You can see and revoke the connection on the My agents page at https://app.saveslot.ai.

### Optional: a token for a headless Gateway

A Gateway without a browser can use a token instead. Issue one from the SaveSlot command line:

```sh
npm install -g @fluxvita/saveslot
saveslot login --profile cloud
saveslot connect http --profile cloud --name OpenClaw
```

Put the token it prints in OpenClaw's `.env` (`~/.openclaw/.env`) as a line `SAVESLOT_TOKEN=<token>`, then replace the plugin's server with one that sends it:

```sh
openclaw mcp set saveslot '{"url":"https://api.saveslot.ai/mcp","transport":"streamable-http","headers":{"Authorization":"Bearer ${SAVESLOT_TOKEN}"}}'
```

An entry under `mcp.servers` with the plugin's server name takes the plugin's place; the skill stays. The token can read, record and create slots; it cannot delete records or make live boards. Add `--scope read` to the `connect` command to let OpenClaw read only.

A connection's name stays taken after it is revoked. To issue a new token, give it a new name (for example `--name "OpenClaw 2"`); `saveslot connection list` shows the names in use.

## What the agent does with it

- **Reads** your records when you ask about your own numbers, progress or past, or want a plan or summary built on them.
- **Records** what you ask it to record or correct. When you mention a new fact that fits one of your tables, it records it without asking first and says in one line what it recorded, so you can have it changed or undone.
- **In group chats** and anywhere else other people can read the replies, it uses SaveSlot only when you ask for it there.
- **Never records** what you only ask about, suppose or chat about, what it inferred and you did not say, or passwords, card numbers and other credentials.
- **Creates a new slot** when you ask to keep a new kind of record, then says its tables, fields and units, so you can ask for changes. It asks first only when it is unclear that you asked.
- **Adds a connected source's tables** to the slot they fit, all of them at once, then says what it added; it asks only when it cannot tell which slot a source belongs to. It reads those linked tables but does not write to them.
- **Changes a slot** as you ask, then says what changed. It asks first before a change of its own, and before dropping a table that has records, saying which table and how many records.
- **Leaves to you** issuing or revoking connections, a slot's policy, removing a slot, export and import, and confirming what only you can: it says so, and hands you an item's confirmation link where it has one.
- **Removes** an entry you name ("remove the 38 from yesterday"): naming it is enough, and it does not ask you to OK a list. It undoes a change you point to, and forgets what you told it only after showing you what would go and you agree. There is no bulk delete.

Your records are kept by SaveSlot's hosted service, with each value's history and the words it came from. See and delete them, or delete your account, at https://app.saveslot.ai; where the data is stored and how long backups keep it is in the [privacy policy](https://saveslot.ai/privacy).

## Update or remove

```sh
openclaw plugins update saveslot
openclaw plugins uninstall saveslot
```

Restart the Gateway after either.

## Troubleshooting

- **No SaveSlot tools in a chat.** The server has no sign-in yet: run `openclaw mcp login saveslot` with the Gateway running. Until then OpenClaw holds back the server's tools instead of failing the turn.
- **`openclaw mcp login` says there is no server named saveslot.** The Gateway is not running, or was started before the plugin was installed. Plugin servers are resolved by the running Gateway; restart it and try again.
- **Calls fail with "unknown tool".** The plugin is older than 0.5.0 and names the SaveSlot tools from before saveslot 0.5: `openclaw plugins update saveslot`, then restart the Gateway.
- **Calls fail with an authorization error.** The connection was revoked or expired: `openclaw mcp logout saveslot`, then `openclaw mcp login saveslot`.
- **Is the plugin loaded?** `openclaw plugins inspect saveslot` shows `Status: enabled` and `MCP servers: saveslot`.

## Requirements

OpenClaw 2026.12.1 or later. A SaveSlot account at https://saveslot.ai. This version needs saveslot 0.5 or later, which the hosted service runs.

## Privacy

The plugin holds no data and sends nothing by itself. OpenClaw calls the SaveSlot server only when the agent uses a SaveSlot tool, with the token from your sign-in, which the Gateway stores.

- Privacy policy: https://saveslot.ai/privacy
- Terms: https://saveslot.ai/terms

## Development

To try a working copy, install it from the checkout. A local path is outside ClawHub's review, so OpenClaw asks for `--force`:

```sh
git clone https://github.com/fluxvita/saveslot-openclaw-plugin.git
openclaw plugins install ./saveslot-openclaw-plugin --force --accept-capabilities
```

`npm run check` runs the unit tests (`test/`): the manifest, the package's `openclaw` block, the entry, the skills' wording, that every tool the skills name is one saveslot 0.5 lists, and that every tool saveslot 0.5 lists is in a skill (or listed in the test with the reason it is not). Node 24 (`.nvmrc`); no dependencies. CI also checks the pull request title, the sign-offs (`git commit -s`, no AI attribution) and scans for secrets.

The package has no build step. The MCP server and the skill are declared in `openclaw.plugin.json`. `index.js`, the entry, registers one `before_prompt_build` hook that adds the skills' text as system guidance (the `saveslot` skill from "When it fits" to before "Connecting", the other two up to their tool lists): OpenClaw shows the model only a shortened list of skills and leaves opening them to the model, which in tests often answered from the tool results alone. A change users should receive bumps `version` in `package.json` and `openclaw.plugin.json` and adds its `CHANGELOG.md` entry.

Before publishing to ClawHub, the package is checked with the ClawHub CLI:

```sh
npx clawhub package validate . --openclaw-version 2026.12.1
npx clawhub package publish . --dry-run
```

Publishing (`clawhub login`, then `clawhub package publish .`) is done by the maintainers, from a public repository. `assets/icon.png` is the catalog icon; the manifest's `recommendedPrompts` are the example prompts on the plugin's page.

## Support

support@saveslot.ai, or https://saveslot.ai/support.

## License

Apache-2.0
