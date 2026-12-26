import assert from "node:assert/strict";
import { test } from "node:test";
import { compileCutList } from "./cutlist.mjs";

const WORDS = [
  { text: "So", start: 0, end: 1 },
  { text: "UM,", start: 1, end: 2 },
  { text: "hello", start: 2, end: 3 },
  { text: "there.", start: 5, end: 6 },
];
const cut = (options) =>
  compileCutList(WORDS, { duration: 8, ...options }).map(({ start, end }) => [start, end]);

test("fillers match whatever their case and punctuation", () => {
  assert.deepEqual(cut({ removeFillers: "um" }), [
    [0, 1],
    [2, 8],
  ]);
});

test("a cut silence keeps a short breath on each side", () => {
  assert.deepEqual(cut({ cutSilence: "1" }), [
    [0, 3.15],
    [4.85, 8],
  ]);
});

test("overlapping removals merge, and a sliver between two cuts is dropped", () => {
  assert.deepEqual(cut({ remove: "1-3,2-4,4.1-5", removeWords: "3" }), [
    [0, 1],
    [6, 8],
  ]);
});

test("kept ranges stop at the end of the media", () => {
  assert.deepEqual(cut({ keep: "0-1,7-99" }), [
    [0, 1],
    [7, 8],
  ]);
});

test("contradictory or impossible edits are refused", () => {
  assert.throws(() => cut({ keep: "0-1", remove: "2-3" }), /mutually exclusive/);
  assert.throws(() => cut({ remove: "3-1" }), /before start/);
  assert.throws(() => cut({ remove: "abc" }), /invalid range/);
  assert.throws(() => cut({ removeWords: "2-9" }), /out of bounds/);
  assert.throws(() => cut({ cutSilence: "0" }), /positive/);
});
