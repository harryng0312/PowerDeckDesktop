// Boots the built renderer in jsdom against a pretend plugin.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { JSDOM } = require("jsdom");

const root = path.join(__dirname, "..");
execFileSync(process.execPath, [path.join(root, "build.mjs")], { stdio: "inherit" });
const bundle = fs.readFileSync(path.join(root, "dist/renderer.js"), "utf8");

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const state = (profile = "00000000_ac") => ({
  plugin_version: "test", ac_power: profile.endsWith("_ac"), per_game_profiles_enabled: true,
  current_profile_id: profile, current_profile: {},
  device_info: { device_name: "Test handheld" },
  update_status: {},
  capabilities: {
    tdp_control: { available: false, method: "soft", has_soft_control: false },
    controller: { available: true }, rog_ally: null, governors: [],
  },
});

function boot(t, plugin) {
  const dom = new JSDOM('<div id="root"></div>', { runScripts: "outside-only", pretendToBeVisual: true });
  const { window } = dom;
  const calls = [];
  let hidden = false;
  Object.defineProperty(window.document, "hidden", { get: () => hidden });
  window.powerdeck = { call: async (method, args) => { calls.push(method); return plugin(method, args); } };
  window.eval(bundle);
  t.after(() => window.close());
  return {
    text: () => window.document.body.textContent,
    count: (method) => calls.filter((name) => name === method).length,
    setHidden(value) {
      hidden = value;
      window.document.dispatchEvent(new window.Event("visibilitychange"));
    },
  };
}

const answering = (profile) => (method) =>
  ({ ok: true, result: method === "get_state" ? state(profile) : true });

test("shows the panel and names the game whose profile is active", async (t) => {
  const app = boot(t, answering("111_ac"));
  await wait(200);
  assert.match(app.text(), /Test handheld/);
  assert.match(app.text(), /Active Game: Game 111/);
});

test("recovers by itself once the plugin is running", async (t) => {
  let running = false;
  const app = boot(t, (method) =>
    running ? answering()(method) : { ok: false, error: "PowerDeck plugin is not running" });
  await wait(200);
  assert.match(app.text(), /not running/);
  running = true;
  await wait(5400);
  assert.match(app.text(), /Test handheld/);
});

test("rests while hidden and re-reads as soon as it is seen again", async (t) => {
  const app = boot(t, answering());
  await wait(200);
  app.setHidden(true);
  const before = app.count("get_state");
  await wait(5400);
  assert.strictEqual(app.count("get_state"), before, "no reads while hidden");
  app.setHidden(false);
  await wait(200);
  assert.strictEqual(app.count("get_state"), before + 1, "one read at once");
});
