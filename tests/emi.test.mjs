import test from "node:test";
import assert from "node:assert/strict";
import { calculateEmi } from "../calculators/emi.js";

test("standard loan", () => {
  const r = calculateEmi({ principal: 1000000, annualRate: 10, months: 120 });
  assert.equal(r.emi, 13215.07);
  assert.equal(r.schedule.at(-1).balance, 0);
});
test("zero interest", () => {
  const r = calculateEmi({ principal: 1000, annualRate: 0, months: 3 });
  assert.equal(r.totalInterest, 0);
  assert.equal(r.totalRepayment, 1000);
});
test("bad input is refused", () => {
  assert.equal(calculateEmi({ principal: 0, annualRate: 10, months: 12 }).ok, false);
});
