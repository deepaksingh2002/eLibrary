import test from "node:test";
import assert from "node:assert/strict";
import { chapterAt, clampPanel, results } from "../lib/practice.ts";
const qs = [
  { topic: "TCP", correct: "A" },
  { topic: "TCP", correct: "B" },
  { topic: "UDP", correct: "C" },
];
test("Retry only mistakes, list each topic once", () =>
  assert.deepEqual(results(qs, ["B", "A", "C"]), {
    score: 1,
    missed: qs.slice(0, 2),
    topics: ["TCP"],
  }));
test("Full marks", () =>
  assert.deepEqual(results(qs, ["A", "B", "C"]), {
    score: 3,
    missed: [],
    topics: [],
  }));
test("Unanswered questions remain for review", () =>
  assert.deepEqual(results(qs, []).missed, qs));
test("Empty quiz", () => assert.equal(results([], []).score, 0));
test("Constrain panel width", () =>
  assert.deepEqual([100, 410, 600].map(clampPanel), [320, 410, 500]));
const chapters = [
  { startPage: 2, endPage: 5, value: "1" },
  { startPage: 6, value: "2" },
];
test("Chapter boundaries are inclusive", () =>
  assert.deepEqual(
    [2, 5, 6, 70].map((n) => chapterAt(chapters, n)),
    ["1", "1", "2", "2"],
  ));
test("No chapter for front matter or missing index", () => {
  assert.equal(chapterAt(chapters, 1), undefined);
  assert.equal(chapterAt([], 5), undefined);
});
