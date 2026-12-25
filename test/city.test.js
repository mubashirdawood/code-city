import { test } from "node:test";
import assert from "node:assert/strict";
import { plan, spiral, stats, NAME } from "../city.js";

const repo = (name, o = {}) => ({ name, size: 100, stargazers_count: 0, fork: false, pushed_at: "2020-01-01T00:00:00Z", language: "Python", ...o });

test("no two buildings share a spot", () => {
  assert.equal(new Set(spiral(100).map(String)).size, 100);
});

test("forks are left out, the biggest sits in the middle, recent ones are lit", () => {
  const now = Date.parse("2026-12-25T00:00:00Z");
  const b = plan([repo("small"), repo("big", { size: 90000, pushed_at: "2026-12-01T00:00:00Z" }), repo("copy", { fork: true })], now);
  assert.deepEqual(b.map((x) => x.repo.name), ["big", "small"]);
  assert.deepEqual([b[0].x, b[0].z, b[0].lit, b[1].lit], [0, 0, true, false]);
  assert.deepEqual(stats(b), { repos: 2, stars: 0, active: 1, tallest: "big" });
});

test("rejects names that are not GitHub usernames", () => {
  for (const bad of ["", "-a", "a/b", "a?x=1", "<img>", "a".repeat(40)]) assert.ok(!NAME.test(bad), bad);
  assert.ok(NAME.test("mubashirdawood"));
});
