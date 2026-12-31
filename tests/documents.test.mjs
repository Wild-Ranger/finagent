import test from "node:test";
import assert from "node:assert/strict";
import { summariseCsv, findFields } from "../documents/extract.js";

test("CSV totals carry no descriptions", () => {
  const r = summariseCsv('Date,Description,Debit,Credit,Balance\n01/11/2026,"Rent, Ravi",15000,,85000\n03/11/2026,Salary,,"1,00,000",185000\n');
  assert.deepEqual([r.moneyIn, r.moneyOut, r.months["2026-11"].out], [100000, 15000, 15000]);
  assert.doesNotMatch(JSON.stringify(r), /Ravi|Salary/);
});
test("document figures skip identifiers", () => {
  const r = findFields("Name: A Person\nLoan Account No 123456789012\nLoan Amount: Rs. 5,00,000\nRate of Interest 9.5 %\nCGST @ 9% 900.00");
  assert.deepEqual(r.fields, { loanAmount: 500000, interestRatePercent: 9.5, cgst: 900 });
});

test("unusual payments skip regular amounts", () => {
  const csv = "Date,Debit\n" + [100, 100, 100, 900, 900, 900, 100, 100, 100, 5000].map((a, i) => `0${(i % 9) + 1}/11/2026,${a}`).join("\n");
  assert.deepEqual(summariseCsv(csv).unusual.map((u) => u.amount), [5000]);
});
