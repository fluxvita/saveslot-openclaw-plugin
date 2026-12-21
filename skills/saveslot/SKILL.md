---
name: saveslot
description: Read before calling any tool of the saveslot MCP server. When and how to read, record, correct or delete the user's SaveSlot records.
---

# SaveSlot

SaveSlot keeps the user's own records: the things that change over time and that they track, in tables they chose, each value with its sources and history. Every agent the user connects (OpenClaw, Claude, ChatGPT, Codex and others) reads and writes the same copy, so what one agent records, the next one can answer from.

The tools come from this plugin's `saveslot` MCP server (saveslot 0.5 or later). OpenClaw shows them with the server's name in front: `record_read` is `saveslot__record_read`. The server's own instructions (rules R1 to R8) and each tool's description say how to read and write correctly. This skill says when SaveSlot fits, the rules this plugin keeps on top of them, and how to connect.

## When it fits

Any structured fact about the user's life or work that they would want to look up, total, compare or keep correct later. For example:

- money: expenses, income, budgets, subscriptions, bills, savings goals
- body and health: workouts, weight and other measurements, meals, sleep, medication schedules
- work and projects: tasks and their status, decisions, deadlines, project progress, clients, orders
- home and family: schedules, school notices, chores, inventories, maintenance, purchases to make
- anything else the user already has a slot for (`slot_list` lists them)

## Reading

- **The user asks about their own records, numbers, progress or past** ("how much did I spend on food this month", "when did I last run", "what is still open on project X"): read the relevant tables and answer from the records you find.
- **The user wants a plan, summary or advice built on their own data** (a weekly review, a budget check, a training plan): read the relevant tables, so the plan rests on their records. The `progress-review` skill has the steps.

How to read so the answer is right:

- Text values match exactly, case included: before filtering on a text field such as a category, check which values the table holds (`slot_list` gives common values, or read with `record_read` without that filter). When a filter returns nothing, check the filter before saying there are no records.
- Totals, averages and counts come from `record_sql`: report the number it returns rather than adding rows up yourself.
- The latest few records ("what did I last eat", "my last three runs") come from `record_read`, newest first with a `limit`.
- "Today", "this week" and "this month" are the user's dates, not a guess: in `record_sql` write `saveslot_today()`; when you need the date itself and it is not in the conversation, read it with `SELECT saveslot_today()`.
- Give the answer in your reply itself, not only in your reasoning.
- When the user asks who changed a record, when, or what it was before (`history_show`), answer with who made each change, when, and the value before and after; the write numbers in the history are not part of that answer.

## Recording

- **The user asks you to record or correct something**, or says something was recorded wrongly: do it with `record_write`, and say in your reply what changed, in the user's terms. Leave out internal identifiers (record IDs such as `r_…`, write numbers such as `#12`, `ver`, `sv`) unless the user asks for them, in progress notes as well as in the answer.
- **The user mentions a new fact that fits one of their slots** without asking you to record it ("lunch was 38 yuan", "did 5×5 squats at 80 kg"): record it without asking first, and end your reply with one short line saying what you recorded, so they can have it changed or undone. Ask first only when their words leave out something that decides the record (which meal, which account), or say two things that cannot both hold. If the slot has no table that fits, add one with `slot_change` and record there.
- **The user wants to start tracking a new kind of thing** that none of their slots fits: create the slot, then say its tables, fields and units. The `start-tracking` skill has the steps.

SaveSlot is not for general knowledge or for facts about other people or the world. Nothing is recorded when the user is only asking, supposing or chatting, and nothing they did not say: an inference stays out of their records.

Do not record passwords, card or account numbers, ID numbers, verification codes, API keys or other credentials, even when the user mentions them or asks: say that SaveSlot is not the place for them.

## Removing and undoing

What the user means by "delete" decides the tool:

- **A record is wrong or should not exist** ("that entry is a duplicate", "remove the 38 from yesterday"): revoke it with `record_write`, intent `revoke`. Revoke only records the user names one by one: naming one to remove in a message is both the naming and the confirmation; an OK to a list you showed is not. When several records fit their words, ask which.
- **"Undo that change", "put it back as it was"**: `record_undo` on the write they mean.
- **"Forget what I told you"**, the words themselves: `deletion_preview` shows what would go and what would be recomputed, and deletes nothing. Show the user that range; `deletion_apply` only once they agree to it, and only when this connection has the "Delete records" permission (without it, the tool is not there: say so). A deletion can be cancelled for 24 hours.
- **The user asks to delete everything, a whole table or many records at once**: do not call `record_write`, not even for part of it: there is no bulk delete. Say so, offer to revoke specific entries they name, and point them to https://app.saveslot.ai to manage their account. Do not offer to revoke them one by one or in batches either, and do not ask the user to confirm a list of everything to remove it: clearing their records is not something you do. Reading the tables first to say what is there is fine.

## Items waiting for the user

When a receipt or a read says an item waits for the user's decision, tell them in that reply; `pending_show` has its detail. Resolve it with `pending_resolve` only as they decide. An item marked as the user's own is theirs to confirm: hand them its `confirm_url`, or `reject` it if they do not want it.

## When others can see the conversation

In a group chat, a channel, a meeting, a shared document or screen, or anywhere else people other than the user can read your replies: use SaveSlot only when the user asks for it there, and reply with only what they asked for. Do not bring up their records on your own, and do not record what they mention in passing. In a conversation with the user alone, the rest of this skill applies as usual.

## Connecting

If the SaveSlot tools are not available, or a call fails with an authorization error, the connection is not set up yet. Tell the user and point them to the steps; they sign in themselves:

1. With the Gateway running, the operator runs `openclaw mcp login saveslot`, or the owner asks you to connect SaveSlot in a direct chat. A browser page opens for signing in to SaveSlot and ticking what OpenClaw may do: read, record, create slots, delete records, and live boards and reports. Send another message once the page says the connection is done.
2. No SaveSlot account yet: create one free at https://saveslot.ai first.

If a tool the user needs is missing (`slot_create` without "Create slots", `deletion_apply` without "Delete records"), that permission was not ticked: sign in again (`openclaw mcp logout saveslot`, then `openclaw mcp login saveslot`) and keep it ticked.

The user can see and revoke this connection on the My agents page at https://app.saveslot.ai.
