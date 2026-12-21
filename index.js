// The plugin's entry. The hosted MCP server and the skills are declared in openclaw.plugin.json.
// The entry adds one thing at runtime: the skills' rules on when and how to read and record, set up
// a new kind of record and review progress, as system guidance on every turn. OpenClaw lists a
// skill to the model by name and a shortened description and leaves opening it to the model; in
// the 12-02 runs the model often answered from the tool results alone, quoting write numbers and
// offering to clear the user's records one by one. The server's own instructions (rules R1 to R8)
// do not make up for it: OpenClaw attaches them to the tools' metadata, cut at 2,000 characters,
// which ends after R2 of saveslot 0.5's rules: the saveslot skill says the rest in its own words
// (R3 to R8, connected data sources), so the guidance carries them. The guidance is the skills' own
// text, so the two never
// disagree, and leaves out what only helps pick a skill or call a tool: connecting, the tool
// lists and the examples. The handler ignores the conversation it is handed. The object has the
// shape definePluginEntry (openclaw/plugin-sdk/plugin-entry) returns, written out so the package
// needs no dependency.

import { readFileSync } from 'node:fs'

const read = (name) => readFileSync(new URL(`./skills/${name}/SKILL.md`, import.meta.url), 'utf8')

/** A skill's body from its title up to the heading `stop`: what the agent needs on every turn. */
const section = (skill, stop) => {
  const body = skill.slice(skill.indexOf('\n# ') + 1)
  const end = body.indexOf(`\n## ${stop}`)
  return (end === -1 ? body : body.slice(0, end)).trim()
}

/**
 * The saveslot skill up to "Connecting", then start-tracking and progress-review up to their tool
 * lists: their steps and output, without the tools, examples and "Not for", which only help the
 * model pick the skill or a tool.
 */
export const guidance = [
  section(read('saveslot'), 'Connecting'),
  section(read('start-tracking'), 'Tools'),
  section(read('progress-review'), 'Tools'),
].join('\n\n')

export default {
  id: 'saveslot',
  name: 'SaveSlot',
  description:
    "The user's long-term record of spending, workouts, budgets, progress and anything else they track, shared by every agent they use.",
  register(api) {
    api.on('before_prompt_build', () => ({ appendSystemContext: guidance }))
  },
}
