// Summary tiles and charts, drawn from the calculator inputs and any uploaded CSV. No chart library.
import { calculateEmi } from "./calculators/emi.js";
import { calculateSip } from "./calculators/sip.js";
import { calculateGst } from "./calculators/gst.js";

const $ = (s) => document.querySelector(s);
const value = (id) => Number($(id).value);
const money = (x) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(x);

function split(id, a, aName, b, bName) {
  const share = a + b ? (a / (a + b)) * 100 : 0;
  $(id).innerHTML = `<div class="bar"><span style="width:${share}%"></span></div><p class="legend"><span>● ${aName} ${money(a)}</span><span>○ ${bName} ${money(b)}</span></p>`;
}

function draw() {
  const emi = calculateEmi({ principal: value("#principal"), annualRate: value("#rate"), months: value("#months") });
  const sip = calculateSip({ monthly: value("#sip-monthly"), annualReturn: value("#sip-rate"), years: value("#sip-years") });
  const gst = calculateGst({ amount: value("#gst-amount"), rate: value("#gst-rate"), mode: $("#gst-mode").value, supply: $("#gst-supply").value });
  if (emi.ok) split("#chart-loan", value("#principal"), "Principal", emi.totalInterest, "Interest");
  if (sip.ok) split("#chart-sip", sip.invested, "Invested", sip.returns, "Returns");
  if (gst.ok) split("#chart-gst", gst.taxable, "Taxable", gst.gst, "GST");
}

for (const [tile, source] of [["#tile-emi", "#emi"], ["#tile-sip", "#sip-value"], ["#tile-gst", "#gst-total"], ["#tile-tax", "#tax-total"]]) {
  new MutationObserver(() => { $(tile).textContent = $(source).textContent; }).observe($(source), { childList: true, characterData: true, subtree: true });
}
document.addEventListener("submit", draw);
for (const id of ["#emi-form", "#sip-form", "#gst-form", "#tax-form"]) $(id).requestSubmit();

document.addEventListener("doc-summary", (event) => {
  const months = Object.entries(event.detail?.months ?? {}).sort();
  const max = Math.max(1, ...months.map(([, m]) => m.out));
  // Month keys and amounts come from our own parser, so no file text reaches this markup.
  $("#chart-spend").innerHTML = months.length
    ? months.map(([key, m]) => `<div class="month"><span>${key}</span><div class="bar"><span style="width:${(m.out / max) * 100}%"></span></div><span>${money(m.out)}</span></div>`).join("")
    : "Upload a transaction CSV to see monthly spending.";
});
