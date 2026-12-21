---
name: start-tracking
description: Read when the user wants to start tracking something none of their SaveSlot slots holds. Find a guide, create the slot, say what it holds.
---

# Start tracking something new

Sets up a place in SaveSlot for a new kind of record when the user asks for one, so every agent they use can record and answer from it.

## Steps

1. **Look first.** Read the user's slots with `slot_list`. If a table already fits, say which one and record there; nothing new is needed. If one of their slots is about this but has no fitting table, add the table with `slot_change` and record there. If an app or device the user connected already records this (`channel_list`), its tables go in as linked tables, as the `saveslot` skill says under "Data from connected apps and devices".
2. **Look for a guide.** `skill_read` lists saveslot's guides to keeping a kind of record (spending, workouts, sleep and more). Read the one that fits (`skill_read` with its `id`) and create what it describes. Only when none fits, draft the smallest slot that holds what the user described: for each table, its fields, each field's type and unit (km, min, the currency they used), and which fields every record needs; a one-sentence description of what the slot records and what not; and the time zone (ask if you do not know it). Name things in the user's words.
3. **Create it when they asked for it.** When the user asked for this slot or to keep such records, create it with `slot_create` right away; there is no draft to approve first. Ask first only when you are unsure they asked (a mention, a question or a supposition is not asking), or when what decides the shape is missing, such as one currency or several. Show a plan before creating only when they ask to see one.
4. **Record what they already said.** If the user gave entries while asking ("I spent 38 on lunch, start tracking my food spending"), record them once the slot exists, and say in one line what you recorded.
5. **Say what you created**: its tables, fields and units, so they can ask for changes. Change it with `slot_change` as they ask.

When `slot_create` is missing or refuses, say why: a connection limited to some slots cannot create one (the user widens it to all slots on the My agents page at https://app.saveslot.ai), and one without the "Create slots" permission does not have the tool (sign in again with `openclaw mcp logout saveslot`, then `openclaw mcp login saveslot`, and keep that permission ticked).

## Output

After creating: the slot's name, then its tables with their fields and units in one or two lines, what you recorded, and an example of how to record in it ("tell me 'ran 5 km in 28 minutes'").

## Tools

- `slot_list`: the slots and tables the user already has.
- `skill_read`: saveslot's guides to keeping a kind of record, and each guide.
- `slot_create`: create the new slot.
- `slot_change`: add a table to a slot they have, or change the new slot as they ask.
- `channel_list`: the apps and devices the user connected, whose tables can go in as linked tables.
- `record_write`: record the first entries the user gave, after the slot exists.

The tools come from this plugin's `saveslot` MCP server. If they are missing, the connection is not set up: the `saveslot` skill says how to connect.

## Examples

- "I want to start tracking my runs."
- "Help me keep a log of what I spend on the kids."
- "Can SaveSlot track my blood pressure readings?"
- "My SaveSlot is empty. Where do I start?"

## Not for

- Facts that fit a table the user has: record them as the `saveslot` skill says.
- Questions about records the user has: the `saveslot` skill, or `progress-review` for a review or plan.
