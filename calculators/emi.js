// Deterministic EMI maths, shared by the page and the agent action.
const paise = (x) => Math.round(x * 100) / 100;

export function calculateEmi({ principal, annualRate, months }) {
  if (!(principal > 0 && principal <= 1e10)) return { ok: false, field: "principal", reason: "Enter a loan amount above 0 and up to 1,000 crore." };
  if (!(annualRate >= 0 && annualRate <= 100)) return { ok: false, field: "annualRate", reason: "Enter an interest rate from 0 to 100." };
  if (!(Number.isInteger(months) && months >= 1 && months <= 600)) return { ok: false, field: "months", reason: "Enter a tenure from 1 to 600 months." };
  const r = annualRate / 1200;
  const emi = paise(r === 0 ? principal / months : (principal * r) / (1 - Math.pow(1 + r, -months)));
  const schedule = [];
  let balance = principal, totalInterest = 0;
  for (let month = 1; month <= months && balance > 0; month++) {
    const interest = paise(balance * r);
    // The last instalment clears whatever rounding left over.
    const repaid = month === months ? balance : Math.min(balance, paise(emi - interest));
    balance = paise(balance - repaid);
    totalInterest = paise(totalInterest + interest);
    schedule.push({ month, payment: paise(repaid + interest), principal: repaid, interest, balance });
  }
  return { ok: true, emi, totalInterest, totalRepayment: paise(principal + totalInterest), schedule };
}
