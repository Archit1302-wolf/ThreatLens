import { el } from "./dom.js";

// Full class names on purpose: Tailwind only keeps classes it finds written out in full (Day 16).
const LABEL_STYLES = {
  Low: "border-emerald-500/40 bg-emerald-500/10 text-emerald-200",
  Medium: "border-amber-500/40 bg-amber-500/10 text-amber-200",
  High: "border-orange-500/40 bg-orange-500/10 text-orange-200",
  Critical: "border-red-500/50 bg-red-500/10 text-red-200",
};
const BAR_STYLES = {
  Low: "bg-emerald-400",
  Medium: "bg-amber-400",
  High: "bg-orange-400",
  Critical: "bg-red-500",
};
const SEVERITY_STYLES = {
  info: "text-slate-400",
  low: "text-sky-300",
  medium: "text-amber-300",
  high: "text-red-300",
};

// **bold** and `code` inside one line. Built as nodes, never as HTML.
function inline(text) {
  const frag = document.createDocumentFragment();
  for (const part of text.split(/(\*\*[^*]+\*\*|`[^`]+`)/)) {
    if (!part) continue;
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      frag.append(el("strong", "font-semibold text-white", part.slice(2, -2)));
    } else if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      frag.append(el("code", "rounded bg-slate-950 px-1 text-emerald-300", part.slice(1, -1)));
    } else {
      frag.append(document.createTextNode(part));
    }
  }
  return frag;
}

// A tiny, safe markdown subset: paragraphs, "- " bullet lists, **bold**, `code`.
export function renderMarkdown(text) {
  const box = el("div", "space-y-2");
  let list = null;
  for (const line of text.split("\n")) {
    if (line.startsWith("- ")) {
      if (!list) {
        list = el("ul", "list-disc space-y-1 pl-5");
        box.append(list);
      }
      const item = el("li");
      item.append(inline(line.slice(2)));
      list.append(item);
    } else {
      list = null;
      if (line.trim()) {
        const p = el("p");
        p.append(inline(line));
        box.append(p);
      }
    }
  }
  return box;
}

export function riskCard(analysis) {
  const label = analysis.risk_label;
  const card = el("div", `rounded-xl border p-3 ${LABEL_STYLES[label]}`);
  card.dataset.testid = "risk-card";
  const top = el("div", "flex items-baseline justify-between");
  top.append(
    el("span", "text-sm font-semibold", `Risk: ${label}`),
    el("span", "text-2xl font-bold", `${analysis.score}/100`),
  );
  const track = el("div", "mt-2 h-2 overflow-hidden rounded-full bg-slate-950");
  const bar = el("div", `h-2 rounded-full ${BAR_STYLES[label]}`);
  bar.style.width = `${analysis.score}%`; // setting style from JS is allowed by the CSP on Day 19
  track.append(bar);
  card.append(top, track);
  return card;
}

export function findingsList(findings) {
  const box = el("details", "rounded-lg bg-slate-900/60 p-3 text-xs");
  box.append(el("summary", "cursor-pointer text-slate-300", `${findings.length} finding(s)`));
  const list = el("ul", "mt-2 space-y-2");
  for (const f of findings) {
    const item = el("li");
    const head = el("div");
    head.append(el("span", `font-semibold uppercase ${SEVERITY_STYLES[f.severity]}`, f.severity), ` ${f.title}`);
    item.append(head, el("p", "text-slate-400", f.detail));
    if (f.evidence) item.append(el("code", "break-all text-slate-500", f.evidence));
    list.append(item);
  }
  box.append(list);
  return box;
}

export function assistantBubble(data) {
  const bubble = el("div", "max-w-[90%] space-y-3 rounded-2xl bg-slate-800 px-4 py-3 text-sm");
  bubble.dataset.role = "assistant";
  bubble.append(riskCard(data.analysis), renderMarkdown(data.reply));
  if (data.analysis.findings.length) bubble.append(findingsList(data.analysis.findings));
  const source = data.llm.mode === "live" ? `Explained by ${data.llm.provider}` : "Demo answer, no AI used";
  bubble.append(el("p", "text-xs text-slate-500", source));
  return bubble;
}
