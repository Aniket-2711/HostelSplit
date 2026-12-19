import { test } from "node:test";
import assert from "node:assert/strict";
import { split } from "../src/lib/split";
test("splits", () => {
  assert.deepEqual(split(100, "equal", ["a","b","c"]), { a: 34, b: 33, c: 33 });
  assert.deepEqual(split(100000, "exact", ["a","b"], { a: 400, b: 600 }), { a: 40000, b: 60000 });
  assert.deepEqual(split(101, "percentage", ["a","b"], { a: 0, b: 100 }), { a: 0, b: 101 });
  assert.throws(() => split(100, "percentage", ["a","b"], { a: 50, b: 49.99 }));
  assert.throws(() => split(100, "exact", ["a"], { a: 2 }));
});
