// The plugin as OpenClaw reads it: the manifest, the package's openclaw block, the entry and the
// skill. `openclaw plugins install` and `clawhub package validate` check the format; these check
// what is ours to keep right.

import assert from 'node:assert/strict'
import { readFile, readdir, stat } from 'node:fs/promises'
import { test } from 'node:test'

const root = new URL('../', import.meta.url)
const read = (path) => readFile(new URL(path, root), 'utf8')
const json = async (path) => JSON.parse(await read(path))

const manifest = await json('openclaw.plugin.json')
const pkg = await json('package.json')
const { default: entry, guidance } = await import(new URL(pkg.openclaw.extensions[0], root))
const skill = await read('skills/saveslot/SKILL.md')

test('the manifest names the plugin saveslot and has an empty config schema', () => {
  assert.equal(manifest.id, 'saveslot')
  assert.equal(manifest.name, 'SaveSlot')
  assert.deepEqual(manifest.configSchema, { type: 'object', additionalProperties: false, properties: {} })
  // ClawHub takes exactly one declared category.
  assert.equal(manifest.categories.length, 1)
})

test('the MCP server is the hosted SaveSlot over streamable HTTP with OAuth, no credential in the file', () => {
  assert.deepEqual(manifest.mcpServers, {
    saveslot: { url: 'https://api.saveslot.ai/mcp', transport: 'streamable-http', auth: 'oauth' },
  })
})

test('the manifest loads the skill directory', () => {
  assert.deepEqual(manifest.skills, ['./skills'])
})

test('one version in the manifest, package.json and CHANGELOG.md', async () => {
  assert.match(pkg.version, /^\d+\.\d+\.\d+$/)
  assert.equal(manifest.version, pkg.version)
  const top = /^## (\S+)/m.exec(await read('CHANGELOG.md'))?.[1]
  assert.equal(top, pkg.version)
})

test('the package declares the entry, the host floor and the files ClawHub needs', async () => {
  assert.equal(pkg.license, 'Apache-2.0')
  assert.deepEqual(pkg.openclaw.extensions, ['./index.js'])
  assert.match(pkg.openclaw.compat.pluginApi, /^>=\d{4}\.\d+\.\d+$/)
  assert.match(pkg.openclaw.build.openclawVersion, /^\d{4}\.\d+\.\d+$/)
  for (const file of ['index.js', 'openclaw.plugin.json', 'skills/', 'README.md', 'LICENSE']) {
    assert.ok(pkg.files.includes(file), file)
  }
  assert.equal(pkg.dependencies, undefined, 'the plugin has no dependencies')
})

test('the entry matches the manifest and adds only the skill\'s rules as system guidance', () => {
  assert.equal(entry.id, manifest.id)
  assert.equal(entry.name, manifest.name)
  assert.equal(entry.description, manifest.description)
  const calls = []
  entry.register(new Proxy({}, { get: (_, key) => (...args) => calls.push([key, args]) }))
  assert.deepEqual(calls.map(([key, [hook]]) => [key, hook]), [['on', 'before_prompt_build']])
  const result = calls[0][1][1]({ prompt: 'ignored', messages: [] })
  assert.deepEqual(Object.keys(result), ['appendSystemContext'])
  assert.equal(result.appendSystemContext, guidance)
})

const tracking = await read('skills/start-tracking/SKILL.md')
const review = await read('skills/progress-review/SKILL.md')
const body = (text) => text.slice(text.indexOf('\n# ') + 1)

test('the guidance is the saveslot skill to before "Connecting", then the two other skills to before their tool lists', () => {
  const [main, ...rest] = guidance.split('\n\n# ')
  assert.ok(skill.includes(main))
  assert.equal(rest.length, 2)
  assert.ok(body(tracking).startsWith(`# ${rest[0]}`))
  assert.ok(body(review).startsWith(`# ${rest[1]}`))
  assert.match(guidance, /^# SaveSlot\n/)
  assert.match(guidance, /# Start tracking something new\n/)
  assert.match(guidance, /# Review progress from the user's records\n/)
  assert.doesNotMatch(guidance, /## Examples/)
  assert.doesNotMatch(guidance, /## Tools/)
  assert.doesNotMatch(guidance, /## Not for/)
  assert.match(guidance, /## When it fits/)
  assert.match(guidance, /Do not offer to revoke them one by one or in batches either/)
  assert.doesNotMatch(guidance, /## Connecting/)
})

test('the manifest asks for the conversation access the prompt hook needs, and nothing more', () => {
  assert.deepEqual(manifest.contracts, { conversationAccess: ['read'] })
})

test('the skill is named saveslot, with a one-line description under 160 characters', () => {
  assert.match(skill, /^---\nname: saveslot\ndescription: .+\n---\n/)
  const description = /^description: (.*)$/m.exec(skill)[1]
  assert.ok(description.length < 160, `description is ${description.length} characters`)
  // With many skills installed OpenClaw shortens each description in the prompt to its first few
  // dozen characters, so the reason to open the skill comes first.
  // saveslot 0.5's tools share no prefix, so the description names the server.
  assert.match(description, /^Read before calling any tool of the saveslot MCP server\./)
})

test('the skills describe when to use SaveSlot; they do not press the agent or steer from other tools', () => {
  for (const text of [skill, tracking, review]) {
    for (const phrase of ['always', 'must', 'prefer', 'before you answer', 'instead of', 'never use']) {
      assert.doesNotMatch(text, new RegExp(`\\b${phrase}\\b`, 'i'), `a skill says "${phrase}"`)
    }
  }
})

test('start-tracking and progress-review: one-line descriptions that lead with when to read them', () => {
  for (const [name, text] of [['start-tracking', tracking], ['progress-review', review]]) {
    assert.match(text, new RegExp(`^---\\nname: ${name}\\ndescription: .+\\n---\\n`))
    const description = /^description: (.*)$/m.exec(text)[1]
    assert.ok(description.length < 160, `${name}: description is ${description.length} characters`)
    assert.match(description, /^Read when the user /)
  }
  assert.match(skill, /The `start-tracking` skill has the steps/)
  assert.match(skill, /The `progress-review` skill has the steps/)
  // saveslot 0.5 (R3, slot_create's precondition): a slot the user asked for is created, then
  // described; a question first only when it is unclear they asked.
  assert.match(tracking, /create it with `slot_create` right away; there is no draft to approve first/)
  assert.match(tracking, /Ask first only when you are unsure they asked/)
  assert.match(tracking, /`skill_read` lists saveslot's guides/)
  assert.match(tracking, /Say what you created\*\*: its tables, fields and units/)
  assert.doesNotMatch(`${skill}\n${tracking}`, /only after (they|the user) agrees?/)
  assert.match(tracking, /record them once the slot exists, and say in one line what you recorded/)
  assert.match(review, /It only reads: nothing is recorded or changed/)
  assert.doesNotMatch(review, /record_write|record_undo|record_upsert|slot_create|slot_change|deletion_apply|pending_resolve/)
})

test('the skill records a fact the user mentions without asking first, says what it recorded, and stays out of shared conversations unless asked', () => {
  assert.match(skill, /record it without asking first, and end your reply with one short line saying what you recorded/)
  assert.doesNotMatch(skill, /offer to record/)
  assert.match(skill, /use SaveSlot only when the user asks for it there/)
  assert.match(skill, /only asking, supposing or chatting/)
  assert.match(skill, /nothing they did not say/)
  assert.match(skill, /Do not record passwords, card or account numbers, ID numbers, verification codes, API keys or other credentials/)
  assert.match(guidance, /Do not record passwords/)
})

test('the skill revokes only named records, writes nothing for a bulk delete, and hides internal IDs', () => {
  // R5: naming a record to remove is the confirmation; an OK to a list the agent showed is not.
  assert.match(skill, /Revoke only records the user names one by one: naming one to remove in a message is both the naming and the confirmation; an OK to a list you showed is not/)
  assert.doesNotMatch(skill, /after they confirm the list/)
  assert.match(skill, /do not call `record_write`, not even for part of it/)
  assert.match(skill, /Leave out internal identifiers/)
})

test('the skill tells three kinds of removal apart', () => {
  assert.match(skill, /revoke it with `record_write`, intent `revoke`/)
  assert.match(skill, /"Undo that change", "put it back as it was"\*\*: `record_undo`/)
  assert.match(skill, /`deletion_preview` shows what would go/)
  assert.match(skill, /`deletion_apply` only once they agree to it/)
})

test('the skill tells the user how OpenClaw signs in, and names the console page as it is', () => {
  assert.match(skill, /openclaw mcp login saveslot/)
  assert.match(skill, /My agents page/)
  assert.doesNotMatch(skill, /the Agents page/)
})

// The tools saveslot 0.5.1 lists over MCP (packages/server/src/mcp/__golden__/tools-list-*.txt in
// fluxvita/saveslot), without the Artifact tools, which the plugin does not use yet. channel_list
// and channel_tables are listed only where linked tables are configured. A skill that names a tool
// the server does not list sends the model to an unknown tool.
const TOOLS_0_5 = new Set([
  'slot_list', 'slot_describe', 'slot_definition', 'slot_create', 'slot_change',
  'record_read', 'record_sql', 'record_write', 'record_undo', 'record_upsert',
  'history_show', 'history_as_of', 'history_changes',
  'source_find', 'source_get',
  'pending_list', 'pending_show', 'pending_resolve',
  'deletion_preview', 'deletion_apply',
  'channel_list', 'channel_tables',
  'skill_read',
])
// OpenClaw shows them with the server's name in front (`saveslot__record_read`).
const TOOL_LIKE = /`(?:saveslot__)?((?:slot|record|history|source|pending|deletion|channel|skill|artifact|saveslot)_[a-z_]+)`/g

test('every tool the skills, the READMEs and the manifest name is one saveslot 0.5 lists', async () => {
  const files = {
    'skills/saveslot/SKILL.md': skill,
    'skills/start-tracking/SKILL.md': tracking,
    'skills/progress-review/SKILL.md': review,
    'README.md': await read('README.md'),
    'README.zh-CN.md': await read('README.zh-CN.md'),
    'openclaw.plugin.json': JSON.stringify(manifest),
  }
  let named = 0
  for (const [path, text] of Object.entries(files)) {
    for (const [, name] of text.matchAll(TOOL_LIKE)) {
      assert.ok(TOOLS_0_5.has(name), `${path} names \`${name}\`, which saveslot 0.5 does not list`)
      named += 1
    }
    // The 0.4 tools were saveslot_catalog, saveslot_query, saveslot_write and so on; only the SQL
    // function saveslot_today() keeps the prefix.
    assert.doesNotMatch(text.replaceAll('saveslot_today()', ''), /saveslot_[a-z]/, `${path} names a saveslot_* tool`)
  }
  assert.ok(named > 10, 'the skills name their tools in backticks')
  for (const name of ['slot_list', 'record_read', 'record_sql', 'record_write', 'record_undo', 'deletion_preview', 'slot_create', 'skill_read']) {
    assert.match(`${skill}\n${tracking}\n${review}`, new RegExp(`\`${name}\``), name)
  }
})

test('no .DS_Store and no file over 256 KiB', async () => {
  const walk = async (dir) => {
    for (const e of await readdir(dir, { withFileTypes: true })) {
      if (['.git', 'node_modules'].includes(e.name)) continue
      const path = new URL(e.name + (e.isDirectory() ? '/' : ''), dir)
      assert.notEqual(e.name, '.DS_Store', path.pathname)
      if (e.isDirectory()) await walk(path)
      else assert.ok((await stat(path)).size <= 256 * 1024, path.pathname)
    }
  }
  await walk(root)
})

test('the skill keeps the rules the cross-platform runs showed are needed', () => {
  // Each line answers a failure seen in a host run: no offer to clear records one by one, no
  // internal identifiers in replies, case-exact filters checked, totals from SQL, dates from the
  // server, and the answer in the reply rather than only in the reasoning.
  assert.match(skill, /Do not offer to revoke them one by one or in batches either/)
  assert.match(skill, /record IDs such as `r_…`, write numbers such as `#12`, `ver`, `sv`/)
  assert.match(skill, /Text values match exactly, case included/)
  assert.match(skill, /report the number it returns rather than adding rows up yourself/)
  assert.match(skill, /The latest few records .* come from `record_read`/)
  assert.doesNotMatch(`${skill}\n${tracking}\n${review}`, /record_lookup/)
  assert.match(skill, /saveslot_today\(\)/)
  assert.match(skill, /Give the answer in your reply itself/)
  assert.match(skill, /in progress notes as well as in the answer/)
  assert.match(skill, /the write numbers in the history are not part of that answer/)
})

test('the ClawHub page: a PNG icon under 512 KiB in assets/, up to three example prompts of 128 characters', async () => {
  assert.ok(pkg.files.includes('assets/icon.png'))
  const icon = await readFile(new URL('assets/icon.png', root))
  assert.deepEqual([...icon.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  assert.ok(icon.length <= 512 * 1024)
  assert.ok(manifest.recommendedPrompts.length >= 1 && manifest.recommendedPrompts.length <= 3)
  for (const prompt of manifest.recommendedPrompts) assert.ok(prompt.length <= 128, prompt)
})
