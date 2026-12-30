import { calculateEmi } from "./calculators/emi.js";

const money = (x) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(x);
const $ = (s) => document.querySelector(s);

$("#emi-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const result = calculateEmi({
    principal: Number($("#principal").value),
    annualRate: Number($("#rate").value),
    months: Number($("#months").value),
  });
  $("#error").textContent = result.ok ? "" : result.reason;
  $("#result").hidden = !result.ok;
  if (!result.ok) return;
  $("#emi").textContent = money(result.emi);
  $("#interest").textContent = money(result.totalInterest);
  $("#total").textContent = money(result.totalRepayment);
  $("#rows").replaceChildren(...result.schedule.map((row) => {
    const tr = document.createElement("tr");
    for (const value of [row.month, money(row.principal), money(row.interest), money(row.balance)]) {
      tr.insertCell().textContent = value;
    }
    return tr;
  }));
});

import { calculateSip } from "./calculators/sip.js";
import { calculateCompound } from "./calculators/compound-interest.js";

function wire(prefix, calculate, fields, lines) {
  $(`#${prefix}-form`).addEventListener("submit", (event) => {
    event.preventDefault();
    const input = Object.fromEntries(Object.entries(fields).map(([name, id]) => [name, Number($(id).value)]));
    const result = calculate(input);
    $(`#${prefix}-error`).textContent = result.ok ? "" : result.reason;
    $(`#${prefix}-result`).hidden = !result.ok;
    if (result.ok) for (const key of lines) $(`#${prefix}-${key}`).textContent = money(result[key]);
  });
}
wire("sip", calculateSip, { monthly: "#sip-monthly", annualReturn: "#sip-rate", years: "#sip-years" }, ["value", "invested", "returns"]);
wire("ci", calculateCompound, { principal: "#ci-principal", annualRate: "#ci-rate", years: "#ci-years", timesPerYear: "#ci-times" }, ["amount", "interest"]);

for (const tab of document.querySelectorAll("[data-tab]")) {
  tab.addEventListener("click", () => {
    for (const other of document.querySelectorAll("[data-tab]")) {
      other.setAttribute("aria-pressed", String(other === tab));
      $(`#panel-${other.dataset.tab}`).hidden = other !== tab;
    }
  });
}
