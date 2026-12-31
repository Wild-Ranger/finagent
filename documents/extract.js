// Pure extraction. Only the figures returned here can ever reach the assistant:
// no names, descriptions, column headings or free text.
const round = (x) => Math.round(x * 100) / 100;

export function parseCsv(text) {
  const rows = [[""]];
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i], row = rows.at(-1);
    if (c === '"') {
      if (quoted && text[i + 1] === '"') { row[row.length - 1] += '"'; i++; } else quoted = !quoted;
    } else if (c === "," && !quoted) row.push("");
    else if (c === "\n" && !quoted) rows.push([""]);
    else if (c !== "\r") row[row.length - 1] += c;
  }
  return rows.filter((r) => r.some((v) => v.trim()));
}

const toNumber = (v = "") => {
  const s = v.replace(/₹|rs\.?|inr|,|\s|(cr|dr)\.?$/gi, "").replace(/^\((.*)\)$/, "-$1");
  return s && Number.isFinite(Number(s)) ? Number(s) : null;
};
const NAMES = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
function monthOf(v = "") {
  let m = v.match(/^\s*(\d{4})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}`;
  m = v.match(/^\s*\d{1,2}[-/ ](\d{1,2}|[a-z]{3})[a-z]*[-/ ](\d{2,4})/i); // day first
  if (!m) return null;
  const n = Number(m[1]) || NAMES.indexOf(m[1].toLowerCase()) + 1;
  return n >= 1 && n <= 12 ? `${m[2].length === 2 ? "20" + m[2] : m[2]}-${String(n).padStart(2, "0")}` : null;
}

export function summariseCsv(text) {
  const rows = parseCsv(text.replace(/^\uFEFF/, ""));
  const has = (row, re) => row.findIndex((v) => re.test(v.trim()));
  const start = rows.findIndex((r) => has(r, /debit|credit|withdraw|deposit|amount/i) >= 0);
  if (start < 0) return { ok: false, reason: "No debit, credit or amount column was found." };
  const head = rows[start];
  const col = { date: has(head, /date/i), out: has(head, /^(debit|withdraw)/i), in: has(head, /^(credit|deposit)/i), amount: has(head, /amount/i), type: has(head, /^(type|dr ?\/ ?cr|cr ?\/ ?dr)$/i) };
  const months = {}, debits = [], dated = [];
  let moneyIn = 0, moneyOut = 0, counted = 0;
  for (const row of rows.slice(start + 1)) {
    let cin = 0, cout = 0;
    if (col.out >= 0 || col.in >= 0) {
      cout = Math.abs(toNumber(row[col.out]) ?? 0);
      cin = Math.abs(toNumber(row[col.in]) ?? 0);
    } else {
      const a = toNumber(row[col.amount]) ?? 0;
      const kind = `${row[col.type] ?? ""} ${row[col.amount] ?? ""}`;
      if (/\b(dr|debit)\b/i.test(kind) || (a < 0 && !/\b(cr|credit)\b/i.test(kind))) cout = Math.abs(a); else cin = Math.abs(a);
    }
    if (!cin && !cout) continue;
    counted++; moneyIn += cin; moneyOut += cout;
    if (cout) debits.push(cout);
    const key = monthOf(row[col.date]);
    if (cout) dated.push({ month: key, amount: cout });
    if (key) {
      months[key] ??= { in: 0, out: 0 };
      months[key].in = round(months[key].in + cin);
      months[key].out = round(months[key].out + cout);
    }
  }
  if (!counted) return { ok: false, reason: "No transaction amounts were found." };
  // Unusual: over twice the typical (median) payment and not a regular amount (seen under 3 times).
  const sorted = [...debits].sort((a, b) => a - b);
  const typical = sorted.length ? (sorted[(sorted.length - 1) >> 1] + sorted[sorted.length >> 1]) / 2 : 0;
  const unusual = sorted.length < 5 ? [] : dated.filter((d) => d.amount > 2 * typical && debits.filter((a) => a === d.amount).length < 3).slice(0, 20);
  return { ok: true, kind: "transactions", typicalPayment: round(typical), unusual, transactions: counted, moneyIn: round(moneyIn), moneyOut: round(moneyOut), largestPayments: debits.sort((a, b) => b - a).slice(0, 5), months };
}

const LABELS = {
  loanAmount: "loan amount|principal amount|sanctioned amount", interestRatePercent: "(?:rate of interest|interest rate)",
  emi: "\\bEMI(?: amount)?\\b", tenureMonths: "tenure", outstanding: "(?:principal outstanding|outstanding (?:principal|balance|amount))",
  totalInterest: "total interest", taxableValue: "taxable (?:value|amount)", cgst: "\\bCGST\\b", sgst: "\\bSGST\\b", igst: "\\bIGST\\b",
  invoiceTotal: "(?:grand total|invoice total|total invoice (?:value|amount))",
};

export function findFields(text) {
  const fields = {};
  for (const [key, label] of Object.entries(LABELS)) {
    const gap = /^(cgst|sgst|igst)$/.test(key) ? "(?:\\s*@?\\s*[\\d.]+\\s*%)?[^\\d\\n]{0,25}" : "[^\\d\\n]{0,25}";
    const m = text.match(new RegExp(`(?:${label})${gap}(\\d[\\d,]*(?:\\.\\d+)?)`, "i"));
    // A long unbroken run of digits is more likely an account or phone number.
    if (m && !/^\d{9,}$/.test(m[1])) fields[key] = Number(m[1].replace(/,/g, ""));
  }
  return Object.keys(fields).length
    ? { ok: true, kind: "document figures", fields }
    : { ok: false, reason: "No loan or GST figures were found. Scanned images aren't supported." };
}
