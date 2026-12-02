// The plugin's entry. The hosted MCP server and the skill are declared in openclaw.plugin.json.
// The entry adds one thing at runtime: the skill's rules on when and how to read and record, as
// system guidance on every turn. OpenClaw lists a skill to the model by name and a shortened
// description and leaves opening it to the model; in the 12-02 runs the model often answered from
// the tool results alone, quoting write numbers and offering to clear the user's records one by
// one. The guidance is the skill's own text, so the two never disagree. The handler ignores the
// conversation it is handed. The object has the shape definePluginEntry
// (openclaw/plugin-sdk/plugin-entry) returns, written out so the package needs no dependency.

import { readFileSync } from 'node:fs'

const skill = readFileSync(new URL('./skills/saveslot/SKILL.md', import.meta.url), 'utf8')

/** The skill's body from "When it fits" up to "Connecting": what the agent needs on every turn. */
export const guidance = (() => {
  const body = skill.slice(skill.indexOf('\n# SaveSlot\n') + 1)
  const end = body.indexOf('\n## Connecting')
  return (end === -1 ? body : body.slice(0, end)).trim()
})()

export default {
  id: 'saveslot',
  name: 'SaveSlot',
  description:
    "The user's long-term record of spending, workouts, budgets, progress and anything else they track, shared by every agent they use.",
  register(api) {
    api.on('before_prompt_build', () => ({ appendSystemContext: guidance }))
  },
}
