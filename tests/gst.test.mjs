import test from "node:test";
import assert from "node:assert/strict";
import { calculateGst } from "../calculators/gst.js";
const run = (amount, mode, supply) => calculateGst({ amount, rate: 18, mode, supply });

test("exclusive, within a state", () => {
  const r = run(10000, "exclusive", "intra");
  assert.deepEqual([r.cgst, r.sgst, r.igst, r.total], [900, 900, 0, 11800]);
});
test("inclusive, between states", () => {
  const r = run(11800, "inclusive", "inter");
  assert.deepEqual([r.taxable, r.igst, r.cgst], [10000, 1800, 0]);
});
test("inclusive parts add up to the total", () => {
  const r = run(100, "inclusive", "intra");
  assert.equal(Math.round((r.taxable + r.cgst + r.sgst) * 100), 10000);
});
