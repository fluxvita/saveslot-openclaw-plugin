---
name: start-tracking
description: Read when the user wants to start tracking something none of their SaveSlot tables holds. Draft a new slot; create it only after they agree.
---

# Start tracking something new

Sets up a place in SaveSlot for a new kind of record, with the user's agreement, so every agent they use can record and answer from it.

## Tools

- `saveslot_catalog`: the slots and tables the user already has.
- `saveslot_schema_draft`: create the new slot once the user agrees.
- `saveslot_write`: record the first entries the user gave, after the slot exists.

The tools come from this plugin's `saveslot` MCP server. If they are missing, the connection is not set up: the `saveslot` skill says how to connect.

## Steps

1. **Look first.** Read the user's slots with `saveslot_catalog`. If an existing table already fits, say which one, and record there; nothing new is needed.
2. **Draft it small.** Propose one slot with the fewest tables that hold what the user described: for each table, its fields, each field's type and unit (kg, minutes, the currency they used), and which fields every record needs. Name things in the user's words. Ask only about what changes the shape, such as one currency or several, or sets and reps as well as weight.
3. **Show it in plain words**, a short list of tables and fields, and ask whether to create it.
4. **Create it only after the user agrees**, with `saveslot_schema_draft`. Change the draft as they ask and show it again before creating.
5. **Record what they already said.** If the user gave entries while asking ("I spent 38 on lunch, start tracking my food spending"), record them once the slot exists, and say in one line what you recorded.

When the connection cannot create slots (the tool says so), tell the user: only a connection that can see every slot can create one.

## Output

The draft as a short list, then the question whether to create it. After creating: the slot's name, its tables in one line, and an example of how to record in it ("tell me 'ran 5 km in 28 minutes'").

## Examples

- "I want to start tracking my runs."
- "Help me keep a log of what I spend on the kids."
- "Can SaveSlot track my blood pressure readings?"
- "My SaveSlot is empty. Where do I start?"

## Not for

- Facts that fit a table the user has: record them as the `saveslot` skill says.
- Questions about records the user has: the `saveslot` skill, or `progress-review` for a review or plan.
