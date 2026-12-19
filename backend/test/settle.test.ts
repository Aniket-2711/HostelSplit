import { test } from "node:test";
import assert from "node:assert/strict";
import { settle } from "../src/lib/settle";

function check(b: Record<string, number>, count: number) {
  const t = settle(b);
  assert.equal(t.length, count);
  const left = { ...b };
  for (const x of t) { assert.ok(x.paise > 0); left[x.from] += x.paise; left[x.to] -= x.paise; }
  assert.ok(Object.values(left).every((v) => v === 0));
}

test("empty and settled", () => { check({}, 0); check({ a: 0 }, 0); });
test("one debtor", () => check({ a: 200, b: -100, c: -100 }, 2));
test("finds zero-sum subgroups", () => check({ a: 500, b: 400, c: -400, d: -300, e: -200 }, 3));
test("large group", () => check(Object.fromEntries(Array.from({ length: 20 }, (_, i) => [`p${i}`, i < 10 ? 100 : -100])), 10));
test("rejects unbalanced", () => assert.throws(() => settle({ a: 1 })));
