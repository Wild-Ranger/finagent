import { calculateSip } from "./calculators/sip.js";
import { calculateCompound } from "./calculators/compound-interest.js";
import { calculateEmi } from "./calculators/emi.js";


function simple(actions, name, description, fields, execute) {
  const properties = Object.fromEntries(Object.entries(fields).map(([key, text]) => [key, { type: key === "timesPerYear" ? "integer" : "number", description: text }]));
  actions.register({ name, description, effect: "read", execute,
    inputSchema: { type: "object", additionalProperties: false, required: Object.keys(fields), properties } });
}

export function registerActions(actions) {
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
