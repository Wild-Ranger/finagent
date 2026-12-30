const paise = (x) => Math.round(x * 100) / 100;

export function calculateCompound({ principal, annualRate, years, timesPerYear }) {
  if (!(principal > 0 && principal <= 1e10)) return { ok: false, field: "principal", reason: "Enter a principal above 0 and up to 1,000 crore." };
  if (!(annualRate >= 0 && annualRate <= 100)) return { ok: false, field: "annualRate", reason: "Enter an interest rate from 0 to 100." };
  if (!(years > 0 && years <= 50)) return { ok: false, field: "years", reason: "Enter a duration above 0 and up to 50 years." };
  if (![1, 2, 4, 12, 365].includes(timesPerYear)) return { ok: false, field: "timesPerYear", reason: "Choose yearly, half-yearly, quarterly, monthly or daily." };
  const amount = paise(principal * Math.pow(1 + annualRate / 100 / timesPerYear, timesPerYear * years));
  if (!Number.isFinite(amount) || amount > 1e15) return { ok: false, field: "years", reason: "The result is too large. Lower the rate or duration." };
  return { ok: true, amount, interest: paise(amount - principal) };
}
