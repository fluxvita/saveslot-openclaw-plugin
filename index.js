// The plugin's entry. Everything SaveSlot adds is declared in openclaw.plugin.json: the hosted MCP
// server and the skill. OpenClaw loads both from the manifest, so there is nothing to register at
// runtime. The object has the shape definePluginEntry (openclaw/plugin-sdk/plugin-entry) returns,
// written out so the package needs no dependency.

export default {
  id: 'saveslot',
  name: 'SaveSlot',
  description:
    "The user's long-term record of spending, workouts, budgets, progress and anything else they track, shared by every agent they use.",
  register() {},
}
