# Changelog

## 0.4.1

- The company is written FluxVita Corporation, as on its certificate of incorporation.
- Published to npm as `@fluxvita/saveslot-openclaw-plugin` (0.4.0 was the first version there), and from now on through the release workflow with npm trusted publishing: no npm token is stored, and each version waits for an approval in the `npm-publish` environment.

## 0.4.0

- Two more skills: `start-tracking` sets up a new kind of record (find a fitting table, draft a slot in plain words, create it only after the user agrees, then record what they already said), and `progress-review` builds a review or plan on the user's records (totals from `saveslot_sql`, the period before for comparison, gaps named; it only reads). The `saveslot` skill points to both, and the guidance added to the system prompt on every turn now holds both skills' steps as well.
- The README says what the plugin does, with example prompts, the account it needs, where the records are kept and where to delete them, and links to the privacy policy, the terms and support. A Permissions section says what the per-turn guidance is, why it is there, that the hook does not read, store or send the conversation, and how to turn it off. Install and update from ClawHub.
- The `saveslot` skill does not record passwords, card or account numbers, ID numbers, verification codes, API keys or other credentials, even when the user mentions them.
- The ClawHub page gets the SaveSlot icon (`assets/icon.png`) and three example prompts (`recommendedPrompts`).

## 0.3.0

- A fact the user mentions that fits one of their tables is recorded without asking first, and the reply says in one line what was recorded, so they can have it changed or undone. In a group chat, a channel, a meeting or anywhere else people other than the user can read the replies, the skill uses SaveSlot only when the user asks for it there, and replies with only what they asked for.

## 0.2.0

- The skill's rules reach the agent on every turn: the plugin adds them to the system prompt through a `before_prompt_build` hook, which needs the conversation-access capability approved at install. The hook ignores the conversation.
- The skill keeps the rules the cross-platform runs showed are needed: no offer to clear records one by one or in batches, no internal identifiers in replies, case-exact filters, totals from `saveslot_sql`, dates from `saveslot_today()`, the answer in the reply.
- History answers name who changed a record, when, and the values before and after, without write numbers; internal identifiers stay out of progress notes too.
- The skill's description starts with when to open it, so OpenClaw's shortened skill list still says so.

## 0.1.0

- First release: the SaveSlot MCP server (`https://api.saveslot.ai/mcp`, OAuth sign-in) and a `saveslot` skill that says when SaveSlot fits, when to read, and when to offer to record.
