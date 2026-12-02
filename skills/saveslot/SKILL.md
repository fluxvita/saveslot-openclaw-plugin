---
name: saveslot
description: The user's SaveSlot, their long-term record of spending, workouts, budgets, tasks and anything else they track, shared by every agent they use.
---

# SaveSlot

SaveSlot keeps the user's own records: the things that change over time and that they track, in tables they chose, each value with its sources and history. Every agent the user connects (OpenClaw, Claude, ChatGPT, Codex and others) reads and writes the same copy, so what one agent records, the next one can answer from.

The tools come from this plugin's `saveslot` MCP server. The server's own instructions say how to read and write correctly. This skill says when SaveSlot fits, and how to connect it.

## When it fits

Any structured fact about the user's life or work that they would want to look up, total, compare or keep correct later. For example:

- money: expenses, income, budgets, subscriptions, bills, savings goals
- body and health: workouts, weight and other measurements, meals, sleep, medication schedules
- work and projects: tasks and their status, decisions, deadlines, project progress, clients, orders
- home and family: schedules, school notices, chores, inventories, maintenance, purchases to make
- anything else the user already has a table for (`saveslot_catalog` lists them)

## Reading

- **The user asks about their own records, numbers, progress or past** ("how much did I spend on food this month", "when did I last run", "what is still open on project X"): read the relevant tables and answer from the records you find.
- **The user wants a plan, summary or advice built on their own data** (a weekly review, a budget check, a training plan): read the relevant tables, so the plan rests on their records.

## Recording

- **The user asks you to record, correct or delete something**, or says something was recorded wrongly: do it, and say in your reply what changed, in the user's terms. Leave out internal identifiers (record IDs, versions, write numbers) unless the user asks for them. Revoke only records the user names one by one, after they confirm the list.
- **The user asks to delete everything, a whole table or many records at once**: do not call `saveslot_write`, not even for part of it: there is no bulk delete. Say so, offer to undo specific entries they name, and point them to https://app.saveslot.ai to manage their account. Reading the tables first to list what is there is fine; revoking them is not.
- **The user mentions a new fact that fits one of their tables** without asking you to record it ("lunch was 38 yuan", "did 5×5 squats at 80 kg"): offer to record it, in one short question, and record it once they agree.
- **The user wants to start tracking something new** that no table fits: draft a slot (tables, fields, units), show it, and create it only after they agree.

SaveSlot is not for general knowledge or for facts about other people or the world. Nothing is recorded when the user is only asking, supposing or chatting, and nothing they did not say: an inference stays out of their records.

## Connecting

If the SaveSlot tools are not available, or a call fails with an authorization error, the connection is not set up yet. Tell the user and point them to the steps; they sign in themselves:

1. With the Gateway running, the operator runs `openclaw mcp login saveslot`, or the owner asks you to connect SaveSlot in a direct chat. A browser page opens for signing in to SaveSlot and choosing what OpenClaw may do. Send another message once the page says the connection is done.
2. No SaveSlot account yet: create one free at https://saveslot.ai first.

The user can see and revoke this connection on the Agents page at https://app.saveslot.ai.
