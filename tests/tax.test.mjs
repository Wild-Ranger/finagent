import test from "node:test";
import assert from "node:assert/strict";
import { calculateTax } from "../calculators/tax.js";
const total = (input) => calculateTax(input).total;

test("new regime", () => {
  assert.equal(total({ salary: 1275000 }), 0);
  assert.equal(total({ salary: 1285000 }), 10400); // rebate marginal relief
  assert.equal(total({ salary: 2000000 }), 192400);
});
test("old regime", () => {
  assert.equal(total({ regime: "old", salary: 1000000, deductions: 150000 }), 75400);
});
test("surcharge marginal relief", () => {
  assert.equal(total({ otherIncome: 5100000 }), 1227200);
});
