// The fan curve editor driven by a controller, as in Gaming Mode. Steam's
// Focusable is replaced by one that hands the test its button handlers.
const test = require("node:test");
const assert = require("node:assert");
const path = require("node:path");
const esbuild = require("esbuild");
const { JSDOM } = require("jsdom");

const root = path.join(__dirname, "..");
const components = path.join(root, "../PowerDeck/src/components");

const fakeUi = `
  export * from ${JSON.stringify(path.join(root, "ui/decky-ui.tsx"))};
  export const Focusable = (props) => {
    if (props.onActivate) window.graph = props;
    return <div>{props.children}</div>;
  };
`;
const harness = `
  import { createRoot } from "react-dom/client";
  import { flushSync } from "react-dom";
  import { FanCurveEditor } from ${JSON.stringify(path.join(components, "FanCurveEditor.tsx"))};
  export const act = (run) => flushSync(run);
  export const mount = (node, props) =>
    flushSync(() => createRoot(node).render(<FanCurveEditor {...props} />));
`;

const bundle = async () => (await esbuild.build({
  stdin: { contents: harness, resolveDir: root, loader: "tsx" },
  bundle: true, write: false, format: "iife", globalName: "harness",
  tsconfigRaw: { compilerOptions: { jsx: "react-jsx" } },
  define: { "process.env.NODE_ENV": '"production"' },
  plugins: [{
    name: "stand-ins",
    setup(build) {
      build.onResolve({ filter: /^@decky\/ui$/ }, () => ({ path: "ui", namespace: "fake" }));
      build.onLoad({ filter: /.*/, namespace: "fake" }, () => ({ contents: fakeUi, loader: "tsx", resolveDir: root }));
      build.onResolve({ filter: /^react(-dom|-icons)?(\/.*)?$/ }, (args) =>
        args.pluginData === "here"
          ? undefined
          : build.resolve(args.path, { resolveDir: root, kind: args.kind, pluginData: "here" }));
    },
  }],
})).outputFiles[0].text;
let code;

const BUTTON = { up: 9, down: 10, left: 11, right: 12 };
const floor = [[40, 20], [60, 20], [70, 30], [80, 50], [90, 80]];
const defaults = [[45, 25], [60, 40], [70, 60], [80, 80], [90, 100]];

async function editor(t, points = defaults, onSave = async () => true) {
  code ??= await bundle();
  const { window } = new JSDOM('<div id="root"></div>', { runScripts: "outside-only" });
  t.after(() => window.close());
  window.eval(code);
  const sent = [];
  window.harness.mount(window.document.getElementById("root"), {
    points, floor, defaults, editable: true, temp: 60, rpm: 1700,
    onSave: (curve) => { sent.push(curve); return onSave(curve); },
  });
  const event = (button) => ({ detail: { button }, preventDefault() {}, stopPropagation() {} });
  const act = (run) => {
    let out;
    window.harness.act(() => { out = run(window.graph); });
    return out;
  };
  return {
    sent,
    graph: () => window.graph,
    a: () => act((g) => g.onActivate()),
    b: () => act((g) => g.onCancel(event(2))),
    x: () => act((g) => g.onSecondaryButton(event(3))),
    y: () => act((g) => g.onOptionsButton(event(4))),
    press: (name) => act((g) => g.onGamepadDirection(event(BUTTON[name]))),
    values: () => [...window.document.querySelectorAll("[aria-valuetext]")]
      .map((node) => node.getAttribute("aria-valuetext")),
    text: () => window.document.body.textContent,
    async click(label) {
      const button = [...window.document.querySelectorAll("button")].find((b) => b.textContent === label);
      assert.ok(button, `button ${label}`);
      window.harness.act(() => button.click());
      await new Promise((resolve) => setTimeout(resolve, 0));
    },
  };
}

test("a grabbed point moves one degree or percent, and only B lets go", async (t) => {
  const app = await editor(t);
  app.a();
  app.press("right");
  app.a();
  assert.strictEqual(app.graph().onCancelActionDescription, "Release");
  assert.strictEqual(app.graph().onOKActionDescription, "");
  assert.strictEqual(app.graph().onSecondaryButton, undefined);
  assert.strictEqual(app.graph().onOptionsButton, undefined);
  app.press("up");
  app.press("right");
  assert.strictEqual(app.values()[1], "61° · 41%");
  app.a();
  app.press("down");
  assert.strictEqual(app.values()[1], "61° · 40%", "A did not let go");
  app.b();
  assert.strictEqual(app.graph().onCancelActionDescription, "Done");
});

test("a percent raised by the floor comes back when the point moves back", async (t) => {
  const app = await editor(t, [[65, 25], [90, 100]]);
  app.a();
  app.a();
  for (let i = 0; i < 5; i++) app.press("right");
  assert.strictEqual(app.values()[0], "70° · 30%");
  for (let i = 0; i < 5; i++) app.press("left");
  assert.strictEqual(app.values()[0], "65° · 25%");
});

test("X adds after the selected point and Y deletes it", async (t) => {
  const app = await editor(t);
  app.a();
  assert.strictEqual(app.graph().onSecondaryActionDescription, "Add");
  app.x();
  assert.strictEqual(app.values()[1], "52° · 32%");
  assert.strictEqual(app.graph().onOptionsActionDescription, "Delete");
  app.y();
  assert.deepStrictEqual(app.values().slice(0, 2), ["45° · 25%", "60° · 40%"]);
});

test("up and down are left to Steam until a point is grabbed", async (t) => {
  const app = await editor(t);
  app.a();
  assert.strictEqual(app.press("down"), false);
});

test("a refused save keeps the draft and says so", async (t) => {
  const app = await editor(t, defaults, async () => false);
  app.a();
  app.x();
  await app.click("Save");
  assert.match(app.text(), /Save failed/);
  assert.match(app.text(), /Unsaved/);
});

test("Reset puts the default curve in the draft without saving it", async (t) => {
  const app = await editor(t, [[50, 40], [90, 100]]);
  await app.click("Reset");
  assert.strictEqual(app.values().length, 5);
  assert.match(app.text(), /Unsaved/);
  assert.strictEqual(app.sent.length, 0);
});
