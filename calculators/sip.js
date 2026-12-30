const paise = (x) => Math.round(x * 100) / 100;

// Each instalment is paid at the start of its month; returns compound monthly.
export function calculateSip({ monthly, annualReturn, years }) {
  if (!(monthly > 0 && monthly <= 1e8)) return { ok: false, field: "monthly", reason: "Enter a monthly investment above 0 and up to 10 crore." };
  if (!(annualReturn >= 0 && annualReturn <= 50)) return { ok: false, field: "annualReturn", reason: "Enter an expected return from 0 to 50." };
  if (!(Number.isInteger(years) && years >= 1 && years <= 50)) return { ok: false, field: "years", reason: "Enter a whole number of years from 1 to 50." };
  const i = annualReturn / 1200, n = years * 12;
  const value = paise(i === 0 ? monthly * n : monthly * ((Math.pow(1 + i, n) - 1) / i) * (1 + i));
  const invested = paise(monthly * n);
  return { ok: true, invested, returns: paise(value - invested), value };
}
