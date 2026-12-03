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

test('the guidance is the skill text from "When it fits" to before "Connecting"', () => {
  assert.ok(skill.includes(guidance))
  assert.match(guidance, /^# SaveSlot\n/)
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
  assert.match(description, /^Read before any saveslot_\* tool call\./)
})

test('the skill describes when to use SaveSlot; it does not press the agent or steer from other tools', () => {
  for (const phrase of ['always', 'must', 'prefer', 'before you answer', 'instead of', 'never use']) {
    assert.doesNotMatch(skill, new RegExp(`\\b${phrase}\\b`, 'i'), `the skill says "${phrase}"`)
  }
})

test('the skill records a fact the user mentions without asking first, says what it recorded, and stays out of shared conversations unless asked', () => {
  assert.match(skill, /record it without asking first, and end your reply with one short line saying what you recorded/)
  assert.doesNotMatch(skill, /offer to record/)
  assert.match(skill, /use SaveSlot only when the user asks for it there/)
  assert.match(skill, /only asking, supposing or chatting/)
  assert.match(skill, /nothing they did not say/)
})

test('the skill revokes only named records, writes nothing for a bulk delete, and hides internal IDs', () => {
  assert.match(skill, /Revoke only records the user names one by one, after they confirm the list/)
  assert.match(skill, /do not call `saveslot_write`, not even for part of it/)
  assert.match(skill, /Leave out internal identifiers/)
})

test('the skill tells the user how OpenClaw signs in', () => {
  assert.match(skill, /openclaw mcp login saveslot/)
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
  assert.match(skill, /saveslot_today\(\)/)
  assert.match(skill, /Give the answer in your reply itself/)
  assert.match(skill, /in progress notes as well as in the answer/)
  assert.match(skill, /the write numbers in the history are not part of that answer/)
})
