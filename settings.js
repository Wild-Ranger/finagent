import { blocked } from "./permissions.js";

const $ = (s) => document.querySelector(s);
const make = (tag, text) => Object.assign(document.createElement(tag), { textContent: text });
const ACTIONS = {
  calculate_emi: "Loan EMI calculator", calculate_sip: "SIP calculator", calculate_compound_interest: "Compound interest calculator",
  calculate_gst: "GST calculator", calculate_income_tax: "Income tax estimate", get_document_summary: "Figures from your document (also needs the sharing box)",
};

for (const [name, label] of Object.entries(ACTIONS)) {
  const row = make("label", "");
  const box = Object.assign(document.createElement("input"), { type: "checkbox", checked: true });
  box.addEventListener("change", () => (box.checked ? blocked.delete(name) : blocked.add(name)));
  row.className = "check";
  row.append(box, ` ${label}`);
  $("#permissions").append(row);
}

try {
  const network = await (await fetch("./financial.network.json")).json();
  $("#agents").replaceChildren(...network.tools.map((agent) => {
    const card = make("div", "");
    const uses = (agent.tools ?? []).map((t) => t.replace("website_", "")).join(", ");
    card.append(make("strong", agent.name), make("p", agent.function?.description ?? ""), make("p", `Can call: ${uses || "nothing"}`));
    return card;
  }));
} catch {
  $("#agents").textContent = "The agent list couldn't be loaded.";
}

const mirror = () => { $("#net-state").textContent = $("#ai-state").textContent; };
new MutationObserver(mirror).observe($("#ai-state"), { childList: true, characterData: true, subtree: true });
mirror();

$("#cleanup").addEventListener("click", () => {
  if (!confirm("Clear the uploaded document, your calculator entries and this page's chat?")) return;
  // Reloading drops everything held in memory and restores the sample values.
  for (const form of document.querySelectorAll("form")) form.reset();
  $("#doc-clear").click();
  location.reload();
});
