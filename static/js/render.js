import { el } from "./dom.js";
import { icon } from "./icons.js";
import { showToast } from "./toast.js";

const SVG_NS = "http://www.w3.org/2000/svg";

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

function animateCount(node, target, durationMs = 420) {
  const goal = Math.max(0, Math.min(100, Number(target) || 0));
  if (goal === 0 || prefersReducedMotion()) {
    node.textContent = String(goal);
    return;
  }
  const start = performance.now();
  function frame(now) {
    const progress = Math.min(1, (now - start) / durationMs);
    const eased = 1 - Math.pow(1 - progress, 3);
    node.textContent = String(Math.round(eased * goal));
    if (progress < 1) requestAnimationFrame(frame);
  }
  node.textContent = "0";
  requestAnimationFrame(frame);
}

export const RISK_META = {
  Low: {
    hex: "#16A34A",
    badge: "border-green-200 bg-green-50 text-[#16A34A] dark:border-green-900/60 dark:bg-green-950/50 dark:text-green-400",
    bar: "bg-[#16A34A]",
    topAccent: "border-t-2 border-t-[#16A34A]",
    icon: "check-circle",
    verdict: "Looks Safe — Low Threat Risk",
    summary: "No strong threat signals matched our static rules. Stay cautious with unexpected requests.",
  },
  Medium: {
    hex: "#D97706",
    badge: "border-amber-200 bg-amber-50 text-[#D97706] dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-400",
    bar: "bg-[#D97706]",
    topAccent: "border-t-2 border-t-[#D97706]",
    icon: "alert-triangle",
    verdict: "Proceed With Caution — Medium Risk",
    summary: "Suspicious indicators were found. Verify the sender through an official channel before acting.",
  },
  High: {
    hex: "#EA580C",
    badge: "border-orange-200 bg-orange-50 text-[#EA580C] dark:border-orange-900/60 dark:bg-orange-950/50 dark:text-orange-400",
    bar: "bg-[#EA580C]",
    topAccent: "border-t-2 border-t-[#EA580C]",
    icon: "shield-alert",
    verdict: "Likely Scam or Phishing — High Risk",
    summary: "High likelihood of a scam or phishing attempt. Do not click links, share codes, or pay.",
  },
  Critical: {
    hex: "#DC2626",
    badge: "border-red-200 bg-red-50 text-[#DC2626] dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-400",
    bar: "bg-[#DC2626]",
    topAccent: "border-t-2 border-t-[#DC2626]",
    icon: "alert-octagon",
    verdict: "Severe Threat Detected — Critical Risk",
    summary: "Strong multi-signal scam pattern detected. Delete and report this message immediately.",
  },
};

const SEVERITY_BADGE = {
  info: "border-slate-200 bg-slate-100 text-[#64748B] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300",
  low: "border-green-200 bg-green-50 text-[#16A34A] dark:border-green-900/60 dark:bg-green-950/50 dark:text-green-400",
  medium: "border-amber-200 bg-amber-50 text-[#D97706] dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-400",
  high: "border-red-200 bg-red-50 text-[#DC2626] dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-400",
};

const SEVERITY_BORDER = {
  info: "border-l-[3px] border-l-slate-400",
  low: "border-l-[3px] border-l-[#16A34A]",
  medium: "border-l-[3px] border-l-[#D97706]",
  high: "border-l-[3px] border-l-[#DC2626]",
};

function inlineMarkdown(text) {
  const frag = document.createDocumentFragment();
  for (const part of text.split(/(\*\*[^*]+\*\*|`[^`]+`)/)) {
    if (!part) continue;
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      frag.append(el("strong", "font-semibold text-[#0F172A] dark:text-white", part.slice(2, -2)));
    } else if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      frag.append(el("code", "rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-[#059669] dark:bg-slate-800 dark:text-emerald-400", part.slice(1, -1)));
    } else {
      frag.append(document.createTextNode(part));
    }
  }
  return frag;
}

export function renderMarkdown(text) {
  const box = el("div", "space-y-2.5 text-sm leading-relaxed text-[#0F172A]/90 dark:text-slate-200");
  let list = null;
  for (const line of String(text || "").split("\n")) {
    if (line.startsWith("- ") || line.startsWith("* ")) {
      if (!list) {
        list = el("ul", "list-disc space-y-1.5 pl-5");
        box.append(list);
      }
      const item = el("li");
      item.append(inlineMarkdown(line.slice(2)));
      list.append(item);
    } else {
      list = null;
      if (line.trim()) {
        const p = el("p");
        p.append(inlineMarkdown(line));
        box.append(p);
      }
    }
  }
  return box;
}

function buildRing(score, hexColor) {
  const wrap = el("div", "relative flex h-[104px] w-[104px] shrink-0 items-center justify-center rounded-2xl border border-[#E2E8F0]/80 bg-[#F8FAFC]/80 p-1 dark:border-slate-800 dark:bg-slate-950/70");
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 88 88");
  svg.setAttribute("class", "h-24 w-24 -rotate-90");
  svg.setAttribute("aria-hidden", "true");

  const radius = 36;
  const circumference = 2 * Math.PI * radius;

  const track = document.createElementNS(SVG_NS, "circle");
  track.setAttribute("cx", "44");
  track.setAttribute("cy", "44");
  track.setAttribute("r", String(radius));
  track.setAttribute("fill", "none");
  track.setAttribute("stroke-width", "7");
  track.setAttribute("class", "tl-ring-track");

  const clamped = Math.max(0, Math.min(100, score));
  const targetOffset = circumference * (1 - clamped / 100);

  const fill = document.createElementNS(SVG_NS, "circle");
  fill.setAttribute("cx", "44");
  fill.setAttribute("cy", "44");
  fill.setAttribute("r", String(radius));
  fill.setAttribute("fill", "none");
  fill.setAttribute("stroke-width", "7");
  fill.setAttribute("stroke-linecap", "round");
  fill.setAttribute("class", "tl-ring-fill");
  fill.style.stroke = hexColor;
  fill.style.strokeDasharray = String(circumference);
  if (prefersReducedMotion()) {
    fill.style.strokeDashoffset = String(targetOffset);
  } else {
    fill.style.strokeDashoffset = String(circumference);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        fill.style.strokeDashoffset = String(targetOffset);
      });
    });
  }

  svg.append(track, fill);

  const center = el("div", "absolute inset-0 flex flex-col items-center justify-center");
  const scoreEl = el("span", "font-display text-2xl font-bold tracking-tight tabular-nums text-[#0F172A] dark:text-white", String(clamped));
  animateCount(scoreEl, clamped);
  center.append(
    scoreEl,
    el("span", "font-mono text-[10px] font-medium text-[#64748B] dark:text-slate-400", "/ 100"),
  );
  wrap.append(svg, center);
  return wrap;
}

function deriveRecommendations(analysis) {
  const categories = new Set(analysis.findings.map((f) => f.category));
  const rules = new Set(analysis.findings.map((f) => f.rule));
  const actions = [];

  if (categories.has("secret")) {
    actions.push("Rotate or revoke any API key, password, token, or card details you pasted immediately.");
  }
  if (categories.has("credential") && rules.has("credential_request")) {
    actions.push("Do not reply with OTPs, passwords, PINs, or KYC details. Legitimate banks never ask for them by message.");
  }
  if (categories.has("url")) {
    actions.push("Do not click the link. Open the official website or app directly using a bookmark you trust.");
  }
  if (rules.has("advance_fee_scam") || rules.has("payment_request")) {
    actions.push("Never send money, tokens, gift cards, or scan a QR code to claim a prize or refund.");
  }
  if (categories.has("ip") && !categories.has("url")) {
    actions.push("Check your device or router context before trusting unexpected public IP traffic.");
  }
  if (categories.has("urgency")) {
    actions.push("Ignore artificial deadlines—confirm any account warning via the organization's official helpline.");
  }

  if (actions.length === 0) {
    if (analysis.risk_label === "Low") {
      actions.push("No obvious red flags matched our static rules, though you should still verify unexpected requests independently.");
      actions.push("Keep 2FA enabled and avoid sharing sensitive details if anything feels unusual.");
    } else {
      actions.push("Treat the message cautiously and confirm the sender through a trusted channel.");
      actions.push("Delete and report the message if you did not expect it.");
    }
  }
  return actions.slice(0, 4);
}

function buildCopyText(data, meta) {
  const lines = [
    `ThreatLens Analysis Report`,
    `Input type: ${meta.scanType || "Message"}`,
    `Risk: ${data.analysis.risk_label} (${data.analysis.score}/100)`,
    `AI mode: ${data.llm.mode} (${data.llm.provider})`,
    "",
    "Findings:",
  ];
  if (data.analysis.findings.length === 0) {
    lines.push("- None");
  } else {
    for (const f of data.analysis.findings) {
      lines.push(`- [${f.severity.toUpperCase()}] ${f.title} (${f.category}/${f.rule}): ${f.detail}`);
    }
  }
  lines.push("", "Explanation:", data.reply);
  return lines.join("\n");
}

export function renderLoadingCard() {
  const card = el("div", "tl-reveal rounded-2xl border border-emerald-600/20 bg-white p-6 shadow-card dark:border-emerald-500/25 dark:bg-slate-900");
  const row = el("div", "flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between");

  const left = el("div", "flex items-center gap-3.5");
  const spinner = el("span", "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-600/15 bg-emerald-50 text-[#059669] dark:border-emerald-500/25 dark:bg-emerald-950/60 dark:text-emerald-400");
  spinner.append(icon("loader", "h-5 w-5 animate-spin"));
  const text = el("div");
  text.append(
    el("p", "font-display text-sm font-semibold text-[#0F172A] dark:text-white", "Inspecting threat indicators..."),
    el("p", "mt-0.5 text-xs text-[#64748B] dark:text-slate-400", "Evaluating URLs, IPs, social engineering signals, and preparing guidance."),
  );
  left.append(spinner, text);

  const pill = el("span", "inline-flex w-fit items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-[#059669] dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-400", "SCANNING");
  row.append(left, pill);

  const shimmerTrack = el("div", "tl-shimmer-bar mt-4 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800");
  card.append(row, shimmerTrack);
  return card;
}

export function renderErrorCard(message, onRetry) {
  const card = el("div", "tl-reveal flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50/70 p-5 sm:flex-row sm:items-center sm:justify-between dark:border-red-900/60 dark:bg-red-950/30");
  const left = el("div", "flex items-start gap-3");
  const badge = el("span", "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-red-100 text-[#DC2626] dark:bg-red-950 dark:text-red-400");
  badge.append(icon("alert-octagon", "h-4 w-4"));
  const text = el("div");
  text.append(
    el("p", "font-display text-sm font-semibold text-[#0F172A] dark:text-white", "Analysis could not be completed"),
    el("p", "mt-0.5 text-sm text-[#DC2626] dark:text-red-300", message),
  );
  left.append(badge, text);

  const retryBtn = el("button", "btn-destructive px-3.5 py-2 text-xs");
  retryBtn.type = "button";
  retryBtn.append(icon("arrow-right", "tl-icon h-3.5 w-3.5"), el("span", "", "Retry scan"));
  retryBtn.addEventListener("click", onRetry);
  card.append(left, retryBtn);
  return card;
}

export function renderResults(data, meta, { expandTechnical = false, onClear }) {
  const { analysis, llm, reply } = data;
  const theme = RISK_META[analysis.risk_label] || RISK_META.Low;
  const wrap = el("div", "space-y-5");

  // 1. Security Report Hero Card
  const riskCard = el("section", `tl-card-enter rounded-2xl border border-[#E2E8F0] ${theme.topAccent} bg-white p-5 shadow-hero sm:p-6 dark:border-slate-800 dark:bg-slate-900`);
  riskCard.dataset.testid = "risk-card";

  const topRow = el("div", "flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between");
  const leftSummary = el("div", "flex flex-col gap-4 sm:flex-row sm:items-center");
  leftSummary.append(buildRing(analysis.score, theme.hex));

  const metaCol = el("div", "min-w-0 space-y-2");
  const badgeRow = el("div", "flex flex-wrap items-center gap-2");
  const riskBadge = el("span", `inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${theme.badge}`);
  riskBadge.append(icon(theme.icon, "h-3.5 w-3.5"), el("span", "", `Risk: ${analysis.risk_label}`));
  const typeBadge = el("span", "inline-flex items-center rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#64748B] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300", meta.scanType || "Message");
  const findingsCountBadge = el("span", "inline-flex items-center rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#64748B] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300", `${analysis.findings.length} signal${analysis.findings.length === 1 ? "" : "s"}`);
  badgeRow.append(riskBadge, typeBadge, findingsCountBadge);

  metaCol.append(
    badgeRow,
    el("h3", "font-display text-lg font-bold tracking-[-0.015em] text-[#0F172A] dark:text-white", theme.verdict),
    el("p", "text-sm leading-relaxed text-[#64748B] dark:text-slate-400", theme.summary),
  );
  leftSummary.append(metaCol);

  const btnCol = el("div", "flex shrink-0 items-center gap-2 self-start");
  const copyBaseClass = "btn-secondary px-3 py-1.5 text-xs";
  const copyBtn = el("button", copyBaseClass);
  copyBtn.type = "button";
  const copyIcon = el("span", "tl-icon");
  copyIcon.append(icon("copy", "h-3.5 w-3.5"));
  const copyLabel = el("span", "", "Copy analysis");
  copyBtn.append(copyIcon, copyLabel);
  copyBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(buildCopyText(data, meta));
      copyBtn.className = "btn-secondary btn-copied px-3 py-1.5 text-xs";
      copyIcon.replaceChildren(icon("check", "tl-check-pop h-3.5 w-3.5"));
      copyLabel.textContent = "Copied";
      showToast("Analysis report copied to clipboard", "success");
      setTimeout(() => {
        copyBtn.className = copyBaseClass;
        copyIcon.replaceChildren(icon("copy", "h-3.5 w-3.5"));
        copyLabel.textContent = "Copy analysis";
      }, 1900);
    } catch {
      copyLabel.textContent = "Copy failed";
      showToast("Could not access clipboard", "error");
    }
  });

  const clearBtn = el("button", "btn-ghost px-3 py-1.5 text-xs");
  clearBtn.type = "button";
  clearBtn.append(icon("x", "tl-icon h-3.5 w-3.5"), el("span", "", "Clear result"));
  clearBtn.addEventListener("click", onClear);

  btnCol.append(copyBtn, clearBtn);
  topRow.append(leftSummary, btnCol);

  // Risk Progress Bar with Threshold Scale
  const meterWrap = el("div", "mt-5 space-y-1.5");
  const track = el("div", "h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800");
  const bar = el("div", `tl-bar-fill h-full rounded-full ${theme.bar}`);
  if (prefersReducedMotion()) {
    bar.style.width = `${analysis.score}%`;
  } else {
    bar.style.width = "0%";
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        bar.style.width = `${analysis.score}%`;
      });
    });
  }
  track.append(bar);

  const scale = el("div", "flex justify-between font-mono text-[10px] text-[#64748B]/90 dark:text-slate-500");
  scale.append(
    el("span", "", "0 · Low"),
    el("span", "", "25 · Medium"),
    el("span", "", "50 · High"),
    el("span", "", "75+ · Critical"),
  );
  meterWrap.append(track, scale);

  riskCard.append(topRow, meterWrap);
  wrap.append(riskCard);

  // 2. Findings + Recommended Actions Grid
  const midGrid = el("div", "grid gap-5 lg:grid-cols-5");

  // Findings Section (3 cols)
  const findingsCard = el("section", "tl-card-enter tl-stagger-1 lg:col-span-3 rounded-[14px] border border-[#E2E8F0] bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900");
  const findingsHead = el("div", "flex items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3 dark:border-slate-800");
  findingsHead.append(
    el("h3", "font-display text-sm font-semibold text-[#0F172A] dark:text-white", "Rule-Based Findings"),
    el("span", "rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-[#64748B] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300", `${analysis.findings.length} detected`),
  );
  findingsCard.append(findingsHead);

  if (analysis.findings.length === 0) {
    const empty = el("div", "mt-4 flex items-start gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 dark:border-slate-800 dark:bg-slate-950/60");
    const okIcon = el("span", "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-green-50 text-[#16A34A] dark:bg-green-950/60");
    okIcon.append(icon("check-circle", "h-4 w-4"));
    const emptyText = el("div");
    emptyText.append(
      el("p", "text-sm font-semibold text-[#0F172A] dark:text-white", "No rule triggers matched"),
      el("p", "mt-0.5 text-xs leading-relaxed text-[#64748B] dark:text-slate-400", "None of the static URL, IP, credential, urgency, secret, or scam pattern rules matched this input."),
    );
    empty.append(okIcon, emptyText);
    findingsCard.append(empty);
  } else {
    const list = el("div", "mt-4 space-y-3");
    analysis.findings.forEach((f, idx) => {
      const stagger = `tl-stagger-${Math.min(idx + 1, 6)}`;
      const borderAccent = SEVERITY_BORDER[f.severity] || SEVERITY_BORDER.info;
      const row = el("div", `tl-card-enter ${stagger} rounded-xl border border-[#E2E8F0] ${borderAccent} bg-[#F8FAFC]/75 p-3.5 transition-colors hover:bg-white dark:border-slate-800 dark:bg-slate-950/60 dark:hover:bg-slate-950`);
      const head = el("div", "flex flex-wrap items-center justify-between gap-2");
      const titleGroup = el("div", "flex items-center gap-2");
      titleGroup.append(el("span", "text-sm font-semibold text-[#0F172A] dark:text-white", f.title));
      const pills = el("div", "flex items-center gap-1.5");
      pills.append(
        el("span", "rounded-md border border-[#E2E8F0] bg-white px-2 py-0.5 font-mono text-[10.5px] font-medium uppercase tracking-wide text-[#64748B] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400", f.category),
        el("span", `rounded-md border px-2 py-0.5 font-mono text-[10.5px] font-semibold uppercase tracking-wide ${SEVERITY_BADGE[f.severity] || SEVERITY_BADGE.info}`, f.severity),
      );
      head.append(titleGroup, pills);
      row.append(head, el("p", "mt-1.5 text-xs leading-relaxed text-[#64748B] dark:text-slate-400", f.detail));
      if (f.evidence) {
        const evWrap = el("div", "mt-2.5 flex flex-wrap items-center gap-1.5");
        evWrap.append(
          el("span", "text-[11px] font-medium text-[#64748B] dark:text-slate-400", "Matched:"),
          el("code", "break-all rounded-md border border-[#E2E8F0] bg-white px-2 py-0.5 font-mono text-[11px] text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200", f.evidence),
        );
        row.append(evWrap);
      }
      list.append(row);
    });
    findingsCard.append(list);
  }
  midGrid.append(findingsCard);

  // Recommended Actions Card (2 cols)
  const actionsCard = el("section", "tl-card-enter tl-stagger-2 lg:col-span-2 rounded-[14px] border border-[#E2E8F0] bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900");
  const actionsHead = el("div", "flex items-center gap-2 border-b border-[#E2E8F0] pb-3 dark:border-slate-800");
  const shieldWrap = el("span", "flex h-6 w-6 items-center justify-center rounded-md bg-emerald-50 text-[#059669] dark:bg-emerald-950/60 dark:text-emerald-400");
  shieldWrap.append(icon("shield-check", "h-3.5 w-3.5"));
  actionsHead.append(shieldWrap, el("h3", "font-display text-sm font-semibold text-[#0F172A] dark:text-white", "Recommended Actions"));
  actionsCard.append(actionsHead);

  const actionList = el("ul", "mt-4 space-y-3");
  deriveRecommendations(analysis).forEach((step, idx) => {
    const li = el("li", "flex items-start gap-2.5 text-sm leading-relaxed text-[#0F172A]/90 dark:text-slate-200");
    const num = el("span", "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-emerald-600/20 bg-emerald-50 font-mono text-[10.5px] font-bold text-[#059669] dark:border-emerald-500/30 dark:bg-emerald-950/60 dark:text-emerald-400", String(idx + 1));
    li.append(num, el("span", "", step));
    actionList.append(li);
  });
  actionsCard.append(actionList);
  midGrid.append(actionsCard);

  wrap.append(midGrid);

  // 3. AI Explanation Card
  const aiCard = el("section", "tl-card-enter tl-stagger-3 rounded-[14px] border border-[#E2E8F0] bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900");
  const aiHead = el("div", "flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3 dark:border-slate-800");
  const aiTitle = el("div", "flex items-center gap-2");
  const aiIcon = el("span", "flex h-6 w-6 items-center justify-center rounded-md bg-emerald-50 text-[#059669] dark:bg-emerald-950/60 dark:text-emerald-400");
  aiIcon.append(icon("sparkles", "h-3.5 w-3.5"));
  aiTitle.append(aiIcon, el("h3", "font-display text-sm font-semibold text-[#0F172A] dark:text-white", "Plain-English Explanation"));

  const isLive = llm.mode === "live";
  const modePill = el(
    "span",
    isLive
      ? "inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-[#059669] dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-400"
      : "inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-[#D97706] dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-400",
    isLive ? `Live AI · ${llm.provider}` : "Demo Mode · Built-in rules",
  );
  aiHead.append(aiTitle, modePill);
  aiCard.append(aiHead);

  if (!isLive && llm.notice) {
    const notice = el("div", "mt-3 rounded-xl border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200", llm.notice);
    aiCard.append(notice);
  }

  const aiBody = el("div", "mt-4");
  aiBody.append(renderMarkdown(reply));
  aiCard.append(
    aiBody,
    el("p", "mt-3.5 border-t border-[#E2E8F0]/70 pt-3 text-[11px] text-[#64748B] dark:border-slate-800 dark:text-slate-400", "Note: Risk score and labels are determined strictly by the backend rule engine; AI only explains the findings."),
  );
  wrap.append(aiCard);

  // 4. Collapsible Technical Details
  const techDetails = el("details", "tl-card-enter tl-stagger-4 group rounded-[14px] border border-[#E2E8F0] bg-white shadow-card dark:border-slate-800 dark:bg-slate-900");
  techDetails.open = Boolean(expandTechnical);
  const summary = el("summary", "flex cursor-pointer list-none items-center justify-between rounded-[14px] px-5 py-3.5 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-slate-50/80 dark:text-white dark:hover:bg-slate-800/50");
  summary.append(
    el("span", "font-display", "Technical Details"),
    (() => {
      const right = el("span", "flex items-center gap-2 text-xs font-medium text-[#64748B] dark:text-slate-400");
      right.append(el("span", "", "Rule IDs, indicators & engine metadata"), icon("chevron-down", "h-4 w-4 transition-transform group-open:rotate-180"));
      return right;
    })(),
  );
  techDetails.append(summary);

  const techBody = el("div", "space-y-4 border-t border-[#E2E8F0] px-5 py-4 dark:border-slate-800");
  const indicators = el("div", "grid gap-3 sm:grid-cols-4");
  const metaPairs = [
    ["Score", `${analysis.score}/100`],
    ["Risk Label", analysis.risk_label],
    ["Engine Mode", `${llm.mode} (${llm.provider})`],
    ["Matched Rules", String(analysis.findings.length)],
  ];
  for (const [k, v] of metaPairs) {
    const box = el("div", "rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 dark:border-slate-800 dark:bg-slate-950");
    box.append(
      el("p", "text-[11px] font-medium text-[#64748B] dark:text-slate-400", k),
      el("p", "mt-0.5 font-mono text-xs font-semibold tabular-nums text-[#0F172A] dark:text-slate-100", v),
    );
    indicators.append(box);
  }
  techBody.append(indicators);

  if (analysis.findings.length > 0) {
    const tableWrap = el("div", "overflow-x-auto rounded-xl border border-[#E2E8F0] dark:border-slate-800");
    const table = el("table", "w-full text-left text-xs");
    const thead = el("thead", "bg-[#F8FAFC] text-[11px] uppercase tracking-wider text-[#64748B] dark:bg-slate-950 dark:text-slate-400");
    const headRow = el("tr");
    for (const h of ["Rule", "Category", "Severity", "Evidence"]) {
      headRow.append(el("th", "px-3 py-2.5 font-semibold", h));
    }
    thead.append(headRow);
    const tbody = el("tbody", "divide-y divide-[#E2E8F0] dark:divide-slate-800");
    for (const f of analysis.findings) {
      const tr = el("tr", "hover:bg-[#F8FAFC]/80 dark:hover:bg-slate-800/40");
      tr.append(
        el("td", "px-3 py-2 font-mono font-medium text-[#0F172A] dark:text-slate-200", f.rule),
        el("td", "px-3 py-2 text-[#64748B] dark:text-slate-400", f.category),
        el("td", "px-3 py-2 font-mono font-semibold uppercase text-[#0F172A] dark:text-slate-200", f.severity),
        el("td", "px-3 py-2 font-mono break-all text-[#64748B] dark:text-slate-400", f.evidence || "—"),
      );
      tbody.append(tr);
    }
    table.append(thead, tbody);
    tableWrap.append(table);
    techBody.append(tableWrap);
  }

  techDetails.append(techBody);
  wrap.append(techDetails);
  return wrap;
}
