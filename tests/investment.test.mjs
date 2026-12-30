import test from "node:test";
import assert from "node:assert/strict";
import { calculateSip } from "../calculators/sip.js";
import { calculateCompound } from "../calculators/compound-interest.js";

test("SIP", () => {
  assert.ok(Math.abs(calculateSip({ monthly: 10000, annualReturn: 12, years: 10 }).value - 2323390.76) < 0.05);
  assert.equal(calculateSip({ monthly: 500, annualReturn: 0, years: 1 }).value, 6000);
});
test("compound interest", () => {
  assert.equal(calculateCompound({ principal: 100000, annualRate: 10, years: 2, timesPerYear: 1 }).amount, 121000);
  assert.equal(calculateCompound({ principal: 1, annualRate: 1, years: 1, timesPerYear: 3 }).ok, false);
});
