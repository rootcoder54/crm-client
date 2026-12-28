import assert from "node:assert/strict";
import test from "node:test";
import { nextActiveRow, restoredRowIndex } from "../components/datatables/selection-state";

test("checking another row moves the focus anchor across pages", () => {
  assert.equal(nextActiveRow({ a: true }, { a: true, b: true }, "a"), "b");
  assert.equal(nextActiveRow({ a: true, b: true }, { a: true }, "b"), "a");
  assert.equal(nextActiveRow({ a: true }, { a: false }, "a"), null);
});

test("a restored anchor follows the current sort order rather than a saved page number", () => {
  const rows = Array.from({ length: 24 }, (_, i) => ({ id: String(24 - i) }));
  const index = restoredRowIndex(rows, { "2": true, "24": true }, "2");
  assert.equal(index, 22);
  assert.equal(Math.floor(index / 10), 2);
});

test("old, hidden and deleted anchors can only focus selected rows in the current results", () => {
  const rows = [{ id: "a" }, { id: "b" }];
  assert.equal(restoredRowIndex(rows, { b: true }, null), 1);
  assert.equal(restoredRowIndex(rows, { b: true, c: true }, "c"), 1);
  assert.equal(restoredRowIndex(rows, { a: false, c: true }, "a"), -1);
});
