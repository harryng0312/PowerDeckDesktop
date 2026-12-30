// The curve rules, without any interface.
const test = require("node:test");
const assert = require("node:assert");
const path = require("node:path");
const esbuild = require("esbuild");

const source = path.join(__dirname, "../../PowerDeck/src/components/fanCurve.ts");
const code = esbuild.buildSync({ entryPoints: [source], bundle: true, format: "cjs", write: false })
  .outputFiles[0].text;
const loaded = { exports: {} };
new Function("module", "exports", code)(loaded, loaded.exports);
const { movePoint, addPoint, removePoint, canAdd, canRemove, valueOn, sameCurve } = loaded.exports;

const floor = [[40, 20], [60, 20], [70, 30], [80, 50], [90, 80]];
const start = [[45, 25], [60, 40], [70, 60], [90, 100]];

test("raising a point lifts the later ones, and only those below it", () => {
  assert.deepStrictEqual(movePoint(start, 1, 60, 70, floor), [[45, 25], [60, 70], [70, 70], [90, 100]]);
});

test("lowering stops at the point before", () => {
  assert.deepStrictEqual(movePoint(start, 2, 70, 0, floor)[2], [70, 40]);
});

test("lowering stops at the floor", () => {
  assert.deepStrictEqual(movePoint([[75, 60], [90, 100]], 0, 75, 0, floor)[0], [75, 40]);
});

test("moving right into a higher floor raises the point", () => {
  assert.deepStrictEqual(movePoint([[45, 25], [90, 100]], 0, 80, 25, floor)[0], [80, 50]);
});

test("a point cannot cross its neighbours or leave the range", () => {
  assert.strictEqual(movePoint(start, 1, 99, 40, floor)[1][0], 69);
  assert.strictEqual(movePoint(start, 1, 0, 40, floor)[1][0], 46);
  assert.strictEqual(movePoint(start, 0, 0, 25, floor)[0][0], 40);
});

test("the last point stays at 90", () => {
  assert.deepStrictEqual(movePoint(start, 3, 50, 90, floor)[3], [90, 90]);
});

test("add puts a point half way to the next one", () => {
  const out = addPoint(start, 1);
  assert.deepStrictEqual(out.points[2], [65, 50]);
  assert.strictEqual(out.selected, 2);
});

test("add on the last point goes before it", () => {
  assert.deepStrictEqual(addPoint(start, 3).points[3], [80, 80]);
});

test("add needs room and at most ten points", () => {
  assert.strictEqual(canAdd([[89, 80], [90, 80]], 0), false);
  const ten = Array.from({ length: 10 }, (_, i) => [40 + i * 5 + (i === 9 ? 5 : 0), 80]);
  assert.strictEqual(canAdd(ten, 0), false);
});

test("delete keeps two points and the last one", () => {
  assert.strictEqual(canRemove([[45, 25], [90, 100]], 0), false);
  assert.strictEqual(canRemove(start, 3), false);
  assert.deepStrictEqual(removePoint(start, 1), { points: [[45, 25], [70, 60], [90, 100]], selected: 0 });
});

test("reads the curve between and beyond points", () => {
  assert.strictEqual(valueOn(start, 40), 25);
  assert.strictEqual(valueOn(start, 65), 50);
  assert.strictEqual(valueOn(start, 95), 100);
  assert.strictEqual(sameCurve(start, start.map((p) => [...p])), true);
});
