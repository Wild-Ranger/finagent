// Report of the current calculator results and any uploaded figures. Built and saved in the browser.
import { calculateEmi } from "./calculators/emi.js";
import { calculateSip } from "./calculators/sip.js";
import { calculateCompound } from "./calculators/compound-interest.js";
import { calculateGst } from "./calculators/gst.js";
import { calculateTax } from "./calculators/tax.js";

const $ = (s) => document.querySelector(s);
const n = (id) => Number($(id).value);
let figures = null;
document.addEventListener("doc-summary", (e) => { figures = e.detail; });

function rows() {
  const out = [["Section", "Item", "Value"]];
  const add = (section, result, keys) => { if (result.ok) for (const k of keys) out.push([section, k, result[k]]); };
  const emi = { principal: n("#principal"), annualRate: n("#rate"), months: n("#months") };
  const sip = { monthly: n("#sip-monthly"), annualReturn: n("#sip-rate"), years: n("#sip-years") };
  const ci = { principal: n("#ci-principal"), annualRate: n("#ci-rate"), years: n("#ci-years"), timesPerYear: n("#ci-times") };
  const gst = { amount: n("#gst-amount"), rate: n("#gst-rate"), mode: $("#gst-mode").value, supply: $("#gst-supply").value };
  const tax = { year: $("#tax-year").value, regime: $("#tax-regime").value, age: $("#tax-age").value, salary: n("#tax-salary"), otherIncome: n("#tax-other"), deductions: n("#tax-deductions") };
  for (const [section, input, calculate, keys] of [
    ["Loan EMI", emi, calculateEmi, ["emi", "totalInterest", "totalRepayment"]],
    ["SIP", sip, calculateSip, ["invested", "returns", "value"]],
    ["Compound interest", ci, calculateCompound, ["amount", "interest"]],
    ["GST", gst, calculateGst, ["taxable", "cgst", "sgst", "igst", "total"]],
    ["Income tax estimate", tax, calculateTax, ["taxable", "total"]],
  ]) {
    const result = calculate(input);
    if (!result.ok) continue;
    for (const [k, v] of Object.entries(input)) out.push([section, `input: ${k}`, v]);
    add(section, result, keys);
  }
  if (figures?.fields) for (const [k, v] of Object.entries(figures.fields)) out.push(["Document", k, v]);
  if (figures?.months) {
    for (const k of ["transactions", "moneyIn", "moneyOut"]) out.push(["Transactions", k, figures[k]]);
    for (const [month, m] of Object.entries(figures.months).sort()) out.push(["Transactions", `${month} money in`, m.in], ["Transactions", `${month} money out`, m.out]);
  }
  return out;
}

$("#export-csv").addEventListener("click", () => {
  const text = "\uFEFF" + rows().map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
  link.download = "finagent-report.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
});

$("#export-pdf").addEventListener("click", () => {
  const table = document.createElement("table");
  for (const r of rows()) { const tr = table.insertRow(); for (const v of r) tr.insertCell().textContent = v; }
  $("#report").replaceChildren(Object.assign(document.createElement("h1"), { textContent: "FinAgent AI report" }),
    Object.assign(document.createElement("p"), { textContent: `${new Date().toLocaleDateString("en-IN")}. Amounts in rupees, rates in percent. Estimates, not financial or tax advice.` }), table);
  window.print();
});
