// Resident individuals, income taxed at slab rates only. Budget 2026 left these unchanged, so both years share them.
export const YEARS = {
  "2026-27": { label: "Tax Year 2026-27", act: "Income-tax Act, 2025", rebate: "section 156", newRegime: "section 202" },
  "2025-26": { label: "FY 2025-26 (AY 2026-27)", act: "Income-tax Act, 1961", rebate: "section 87A", newRegime: "section 115BAC" },
};
// Each pair is [upper limit of the slab, rate in percent].
const NEW = [[400000, 0], [800000, 5], [1200000, 10], [1600000, 15], [2000000, 20], [2400000, 25], [Infinity, 30]];
const OLD_EXEMPT = { below60: 250000, senior: 300000, superSenior: 500000 };
const oldSlabs = (age) => [[OLD_EXEMPT[age], 0], ...(age === "superSenior" ? [] : [[500000, 5]]), [1000000, 20], [Infinity, 30]];
const SURCHARGE = [[5000000, 10], [10000000, 15], [20000000, 25], [50000000, 37]];

const slabTax = (income, slabs) => slabs.reduce((sum, [top, rate], i) => sum + (Math.max(0, Math.min(income, top) - (i ? slabs[i - 1][0] : 0)) * rate) / 100, 0);
const ten = (x) => Math.round(x / 10) * 10;

function regimeTax(income, regime, age) {
  const slabs = regime === "new" ? NEW : oldSlabs(age);
  const basic = slabTax(income, slabs);
  let tax = basic;
  if (regime === "new") {
    // Full rebate up to 12 lakh, then tax can't exceed the income above 12 lakh.
    tax = income <= 1200000 ? 0 : Math.min(basic, income - 1200000);
  } else if (income <= 500000) tax = Math.max(0, basic - 12500);
  const rateAt = (x) => Math.min(regime === "new" ? 25 : 37, SURCHARGE.reduce((r, [limit, pct]) => (x > limit ? pct : r), 0));
  let withSurcharge = tax * (1 + rateAt(income) / 100);
  const limit = [...SURCHARGE].reverse().find(([l]) => income > l)?.[0];
  // Marginal relief: crossing a surcharge limit can't cost more than the extra income.
  if (limit) withSurcharge = Math.min(withSurcharge, slabTax(limit, slabs) * (1 + rateAt(limit) / 100) + income - limit);
  return { slabTax: tax, surcharge: withSurcharge - tax, cess: withSurcharge * 0.04, total: ten(withSurcharge * 1.04) };
}

export function calculateTax({ year = "2026-27", regime = "new", age = "below60", salary = 0, otherIncome = 0, deductions = 0 }) {
  if (!YEARS[year]) return { ok: false, field: "year", reason: "Choose 2025-26 or 2026-27." };
  if (!["new", "old"].includes(regime) || !(age in OLD_EXEMPT)) return { ok: false, field: "regime", reason: "Choose a regime and an age group." };
  if (![salary, otherIncome, deductions].every((v) => v >= 0 && v <= 1e10)) return { ok: false, field: "salary", reason: "Enter amounts from 0 to 1,000 crore." };
  const work = (r) => {
    const standard = Math.min(salary, r === "new" ? 75000 : 50000);
    const taxable = ten(Math.max(0, salary - standard + otherIncome - (r === "old" ? deductions : 0)));
    return { standardDeduction: standard, taxable, ...regimeTax(taxable, r, age) };
  };
  const other = regime === "new" ? "old" : "new";
  return { ok: true, ...YEARS[year], regime, ...work(regime), otherRegime: other, otherTotal: work(other).total };
}
