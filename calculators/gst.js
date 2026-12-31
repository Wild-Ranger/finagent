const paise = (x) => Math.round((x + Number.EPSILON) * 100) / 100;

// mode: whether the amount excludes or includes GST. supply: within one state (CGST + SGST) or between states (IGST).
export function calculateGst({ amount, rate, mode, supply }) {
  if (!(amount > 0 && amount <= 1e10)) return { ok: false, field: "amount", reason: "Enter an amount above 0 and up to 1,000 crore." };
  if (!(rate >= 0 && rate <= 100)) return { ok: false, field: "rate", reason: "Enter a GST rate from 0 to 100." };
  if (!["exclusive", "inclusive"].includes(mode)) return { ok: false, field: "mode", reason: "Choose exclusive or inclusive." };
  if (!["intra", "inter"].includes(supply)) return { ok: false, field: "supply", reason: "Choose within one state or between states." };
  const intra = supply === "intra";
  let taxable, gst, cgst = 0, sgst = 0, igst = 0, total;
  if (mode === "exclusive") {
    taxable = paise(amount);
    if (intra) cgst = sgst = paise((taxable * rate) / 200);
    else igst = paise((taxable * rate) / 100);
    gst = paise(cgst + sgst + igst);
    total = paise(taxable + gst);
  } else {
    total = paise(amount);
    taxable = paise((total * 100) / (100 + rate));
    gst = paise(total - taxable);
    // An odd paisa goes to SGST so the parts still add up to the total.
    if (intra) { cgst = paise(Math.floor(Math.round(gst * 100) / 2) / 100); sgst = paise(gst - cgst); }
    else igst = gst;
  }
  return { ok: true, taxable, cgst, sgst, igst, gst, total };
}
