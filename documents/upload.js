import { summariseCsv, findFields } from "./extract.js";

// Held in memory only. Nothing is stored, and the file itself is never kept.
let summary = null;
let latest = 0;
const $ = (s) => document.querySelector(s);

export const sharedSummary = () =>
  summary && $("#doc-share").checked ? summary : { ok: false, reason: "No document is shared. Ask the visitor to upload one on the Documents tab and tick the sharing box." };

async function pdfText(file) {
  const pdfjs = await import("../vendor/pdfjs/pdf.min.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("../vendor/pdfjs/pdf.worker.min.mjs", import.meta.url).href;
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  try {
    const pdf = await task.promise;
    if (pdf.numPages > 30) throw new Error("Use a PDF of 30 pages or fewer.");
    let text = "";
    for (let n = 1; n <= pdf.numPages; n++) {
      const { items } = await (await pdf.getPage(n)).getTextContent();
      text += items.map((i) => i.str + (i.hasEOL ? "\n" : " ")).join("") + "\n";
    }
    return text;
  } finally {
    await task.destroy();
  }
}

function clear(message = "") {
  summary = null;
  document.dispatchEvent(new CustomEvent("doc-summary"));
  $("#doc-share").checked = false;
  $("#doc-result").hidden = true;
  $("#doc-output").textContent = "";
  $("#doc-error").textContent = message;
}

$("#doc-file").addEventListener("change", async (event) => {
  const file = event.target.files[0];
  const ticket = ++latest;
  clear();
  if (!file) return;
  const type = file.name.toLowerCase().split(".").pop();
  if (!["pdf", "csv"].includes(type) || file.size > 5 * 1024 * 1024) return clear("Choose a PDF or CSV file up to 5 MB.");
  $("#doc-error").textContent = "Reading the file…";
  try {
    const result = type === "csv" ? summariseCsv(await file.text()) : findFields(await pdfText(file));
    if (ticket !== latest) return;
    if (!result.ok) return clear(result.reason);
    clear();
    summary = result;
    document.dispatchEvent(new CustomEvent("doc-summary", { detail: result }));
    $("#doc-output").textContent = JSON.stringify(result.fields ?? (({ ok, kind, ...rest }) => rest)(result), null, 2);
    $("#doc-result").hidden = false;
  } catch (error) {
    if (ticket === latest) clear(error?.name === "PasswordException" ? "This PDF is password protected. Save an unlocked copy first." : "The file couldn't be read. " + (error?.message ?? ""));
  }
});
$("#doc-clear").addEventListener("click", () => { latest++; $("#doc-file").value = ""; clear(); });
