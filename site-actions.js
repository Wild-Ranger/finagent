import { blocked } from "./permissions.js";
import { calculateTax } from "./calculators/tax.js";
import { calculateGst } from "./calculators/gst.js";
import { calculateSip } from "./calculators/sip.js";
import { calculateCompound } from "./calculators/compound-interest.js";
import { calculateEmi } from "./calculators/emi.js";


function simple(actions, name, description, fields, execute) {
  const properties = Object.fromEntries(Object.entries(fields).map(([key, text]) => [key, { type: key === "timesPerYear" ? "integer" : "number", description: text }]));
  actions.register({ name, description, effect: "read", execute,
    inputSchema: { type: "object", additionalProperties: false, required: Object.keys(fields), properties } });
}

export function registerActions(registry) {
  // Every action checks the visitor's permission in Settings before it runs.
  const actions = { register: (action) => registry.register({ ...action,
    execute: (args, ...rest) => blocked.has(action.name)
      ? { ok: false, reason: "The visitor turned this off under Settings." }
      : action.execute(args, ...rest) }) };
  actions.register({
    name: "calculate_income_tax",
    description: "Estimate Indian income tax for a resident individual, for both regimes. Changes nothing.",
    effect: "read",
    inputSchema: { type: "object", additionalProperties: false, required: ["year", "regime", "age", "salary", "otherIncome", "deductions"],
      properties: {
        year: { type: "string", enum: ["2026-27", "2025-26"] },
        regime: { type: "string", enum: ["new", "old"] },
        age: { type: "string", enum: ["below60", "senior", "superSenior"] },
        salary: { type: "number", description: "Yearly salary or pension in rupees, before standard deduction." },
        otherIncome: { type: "number", description: "Other income taxed at slab rates." },
        deductions: { type: "number", description: "Old-regime deductions, excluding standard deduction." },
      } },
    execute: calculateTax,
  });
  actions.register({
    name: "calculate_gst",
    description: "Calculate taxable amount, CGST, SGST, IGST and invoice total in rupees. Changes nothing.",
    effect: "read",
    inputSchema: { type: "object", additionalProperties: false, required: ["amount", "rate", "mode", "supply"],
      properties: {
        amount: { type: "number", description: "Amount in rupees." },
        rate: { type: "number", description: "Total GST rate in percent." },
        mode: { type: "string", enum: ["exclusive", "inclusive"], description: "Whether the amount excludes or includes GST." },
        supply: { type: "string", enum: ["intra", "inter"], description: "intra: within one state. inter: between states." },
      } },
    execute: calculateGst,
  });
  actions.register({
    name: "get_document_summary",
    description: "Read the figures from the visitor's uploaded PDF or CSV, only if they ticked the sharing box. Changes nothing.",
    effect: "read",
    inputSchema: { type: "object", additionalProperties: false, properties: {} },
    async execute() {
      const { sharedSummary } = await import("./documents/upload.js");
      return sharedSummary();
    },
  });
  actions.register({
    name: "calculate_emi",
    description: "Calculate the monthly EMI, total interest and total repayment in rupees. Changes nothing on the page. Call it for every EMI figure.",
    effect: "read",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["principal", "annualRate", "months"],
      properties: {
        principal: { type: "number", description: "Loan amount in rupees." },
        annualRate: { type: "number", description: "Annual interest rate in percent." },
        months: { type: "integer", description: "Tenure in months." },
      },
    },
    execute(args) {
      const { schedule, ...summary } = calculateEmi(args);
      return schedule ? { ...summary, firstMonth: schedule[0], lastMonth: schedule.at(-1) } : summary;
    },
  });
  simple(actions, "calculate_sip", "Calculate the invested total, estimated returns and final value of a SIP in rupees. Changes nothing on the page.",
    { monthly: "Monthly investment in rupees.", annualReturn: "Expected annual return in percent.", years: "Whole years." }, calculateSip);
  simple(actions, "calculate_compound_interest", "Calculate the final amount and interest earned with compound interest in rupees. Changes nothing on the page.",
    { principal: "Principal in rupees.", annualRate: "Annual rate in percent.", years: "Duration in years.", timesPerYear: "Compounding periods a year: 1, 2, 4, 12 or 365." }, calculateCompound);
}
