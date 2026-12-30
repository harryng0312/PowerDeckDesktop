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

test("edits the custom fan curve and sends it only on Save", async (t) => {
  const defaults = [[45, 25], [60, 40], [70, 60], [80, 80], [90, 100]];
  const fan = {
    available: true, levels: ["auto", "custom", "default"], level: "custom",
    curves: { custom: defaults, default: defaults },
    custom_floor: [[40, 20], [60, 20], [70, 30], [80, 50], [90, 80]],
    percent: 40, temp: 60, rpm: 1700, error: null,
  };
  const sent = [];
  const dom = new JSDOM('<div id="root"></div>', { runScripts: "outside-only", pretendToBeVisual: true });
  const { window } = dom;
  window.Element.prototype.getBoundingClientRect = () => ({ left: 0, top: 0, width: 300, height: 190 });
  window.powerdeck = {
    call: async (method, args) => {
      if (method === "get_state") {
        const result = state();
        result.capabilities.fan_control = fan;
        return { ok: true, result };
      }
      if (method === "get_fan_status") return { ok: true, result: fan };
      if (method === "set_fan_curve") {
        sent.push(args[0]);
        fan.curves = { ...fan.curves, custom: args[0] };
        return { ok: true, result: args[0] };
      }
      return { ok: true, result: true };
    },
  };
  window.eval(bundle);
  t.after(() => window.close());
  await wait(200);
  const doc = window.document;
  const click = async (label) => {
    const button = [...doc.querySelectorAll("button")]
      .find((b) => b.getAttribute("aria-label") === label || b.textContent === label);
    assert.ok(button, `button ${label}`);
    button.click();
    await wait(50);
  };
  const points = () => [...doc.querySelectorAll('[role="slider"][aria-valuetext]')];
  const tapSecondPoint = async () => {
    const [clientX, clientY] = [+points()[1].getAttribute("cx"), +points()[1].getAttribute("cy")];
    for (const type of ["pointerdown", "pointerup"]) {
      doc.querySelector("[data-fan-graph]")
        .dispatchEvent(new window.MouseEvent(type, { bubbles: true, clientX, clientY }));
    }
    await wait(50);
  };

  await click("Fan");
  assert.strictEqual(points().length, 5);

  await tapSecondPoint();
  await click("Add");
  assert.strictEqual(points().length, 6);
  assert.match(doc.body.textContent, /Unsaved/);
  assert.strictEqual(sent.length, 0);

  await click("Discard");
  assert.strictEqual(points().length, 5);

  await tapSecondPoint();
  await click("Delete");
  await click("TDP");
  await click("Fan");
  assert.strictEqual(points().length, 4, "the draft survives leaving the tab");
  await click("Save");
  assert.deepStrictEqual(JSON.parse(JSON.stringify(sent)), [[[45, 25], [70, 60], [80, 80], [90, 100]]]);
  assert.doesNotMatch(doc.body.textContent, /Unsaved/);
});

for (const [locked, message] of [
  ["secure_boot", /Turn off Secure Boot.*BitLocker/s],
  ["intel", /Intel processors are not supported yet/],
]) {
  test(`shows only the lock screen when locked: ${locked}`, async (t) => {
    const app = boot(t, (method) => {
      const result = state();
      result.device_info.locked = locked;
      return { ok: true, result: method === "get_state" ? result : true };
    });
    await wait(200);
    assert.match(app.text(), message);
    assert.match(app.text(), /PowerDeck EX vtest/);
    assert.doesNotMatch(app.text(), /Test handheld|Per-Game Profiles|TDP Control/);
    assert.strictEqual(app.count("apply_settings"), 0);
  });
}

test("switches to the battery profile while plugged in, and back", async (t) => {
  let view = null;
  const sent = [];
  const dom = new JSDOM('<div id="root"></div>', { runScripts: "outside-only", pretendToBeVisual: true });
  const { window } = dom;
  window.powerdeck = {
    call: async (method, args) => {
      if (method === "set_power_source_view") {
        sent.push(args[0]);
        view = args[0] === "ac" ? null : args[0];
      }
      const result = state(view === "battery" ? "111_battery" : "111_ac");
      Object.assign(result, { ac_power: true, source_view: view });
      return { ok: true, result: method === "get_state" ? result : true };
    },
  };
  window.eval(bundle);
  t.after(() => window.close());
  const button = (name) => [...window.document.querySelectorAll("button")]
    .find((b) => b.textContent.includes(name));
  const text = () => window.document.body.textContent;
  await wait(200);
  assert.strictEqual(button("Plugged in").getAttribute("aria-pressed"), "true");
  assert.doesNotMatch(text(), /while plugged in/);

  button("Battery").click();
  await wait(200);
  assert.deepStrictEqual(sent, ["battery"]);
  assert.strictEqual(button("Battery").getAttribute("aria-pressed"), "true");
  assert.match(text(), /Using Battery profile while plugged in/);

  button("Back to Plugged in").click();
  await wait(200);
  assert.deepStrictEqual(sent, ["battery", "ac"]);
  assert.doesNotMatch(text(), /while plugged in/);
});

test("calls itself PowerDeck EX", async (t) => {
  const app = boot(t, answering());
  await wait(200);
  const html = fs.readFileSync(path.join(root, "ui/index.html"), "utf8");
  assert.match(html, /<title>PowerDeck EX<\/title>/);
  assert.match(fs.readFileSync(path.join(root, "install.sh"), "utf8"), /^Name=PowerDeck EX$/m);
});
