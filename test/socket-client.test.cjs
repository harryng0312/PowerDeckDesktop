const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const net = require("node:net");
const os = require("node:os");
const path = require("node:path");

const { call } = require("../socket-client");

const socketPath = () => path.join(fs.mkdtempSync(path.join(os.tmpdir(), "pd-")), "s");

async function serve(t, reply) {
  const file = socketPath();
  const seen = [];
  const server = net.createServer((socket) => socket.once("data", (data) => {
    seen.push(JSON.parse(data));
    socket.end(reply);
  }));
  await new Promise((resolve) => server.listen(file, resolve));
  t.after(() => server.close());
  return { file, seen };
}

test("sends the call and hands back the answer", async (t) => {
  const { file, seen } = await serve(t, '{"ok": true, "result": 7}\n');
  assert.deepStrictEqual(await call(file, "set_fan_level", ["max"]), { ok: true, result: 7 });
  assert.deepStrictEqual(seen, [{ method: "set_fan_level", args: ["max"] }]);
});

test("says the plugin is not running when there is no socket", async () => {
  const answer = await call(socketPath(), "get_state", []);
  assert.strictEqual(answer.ok, false);
  assert.match(answer.error, /not running/);
});

test("copes with a connection closed without an answer", async (t) => {
  const { file } = await serve(t, "");
  assert.deepStrictEqual(await call(file, "get_state", []), { ok: false, error: "PowerDeck EX sent an unreadable answer" });
});
