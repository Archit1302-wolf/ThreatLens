import { clear, el } from "./dom.js";
import { icon } from "./icons.js";
import { RISK_META } from "./render.js";

const THREAT_TOPICS = [
  {
    title: "Phishing Attacks",
    icon: "shield-alert",
    body: "Fake emails or SMS messages pretending to be from a bank, courier, or service to trick you into clicking a link or sharing private details.",
    tip: "Always open your bank's official app or website manually instead of using links inside messages.",
  },
  {
    title: "Suspicious URLs",
    icon: "link",
    body: "Attackers use look-alike spellings (like paypa1 instead of paypal), cheap domain endings (.xyz, .top), URL shorteners, or raw IP links to hide the real site.",
    tip: "Check the actual registered domain right before the first slash before trusting any link.",
  },
  {
    title: "IP Addresses",
    icon: "server",
    body: "An IPv4 address identifies a device on a network. Private ranges (like 192.168.x.x or 10.x.x.x) only exist inside local networks, while public IPs are internet-facing.",
    tip: "Legitimate companies rarely send login links that point directly to a raw IP address.",
  },
  {
    title: "Social Engineering",
    icon: "message-square",
    body: "Scammers impersonate managers, support agents, or government officials to push you into buying gift cards, scanning QR codes, or transferring tokens.",
    tip: "Verify unusual money or gift-card requests by calling the person on a known number.",
  },
  {
    title: "Credential Theft",
    icon: "lock",
    body: "Messages asking you to send or enter your OTP, password, PIN, CVV, or KYC details are the clearest warning sign of an account takeover attempt.",
    tip: "Real support teams never need your OTP or password to verify or unblock your account.",
  },
  {
    title: "Urgency-Based Scams",
    icon: "clock",
    body: "Phrases like 'account blocked in 24 hours', 'legal action', or 'final warning' are designed to create panic so you act before checking carefully.",
    tip: "Pause when a message pressures you to act immediately—urgency is a scammer's favorite tool.",
  },
];

function formatTime(iso) {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

export function renderOverviewRecent(container, history, { onOpenScan, onViewAll }) {
  clear(container);
  if (history.length === 0) return;

  const card = el("section", "tl-card-enter tl-stagger-5 rounded-[14px] border border-[#E2E8F0] bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900");
  const head = el("div", "flex items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3 dark:border-slate-800");
  const titleGroup = el("div", "flex items-center gap-2");
  const badgeIcon = el("span", "flex h-7 w-7 items-center justify-center rounded-lg border border-emerald-600/15 bg-emerald-50 text-[#059669] dark:border-emerald-500/25 dark:bg-emerald-950/60 dark:text-emerald-400");
  badgeIcon.append(icon("history", "h-3.5 w-3.5"));
  titleGroup.append(badgeIcon, el("h3", "font-display text-sm font-semibold text-[#0F172A] dark:text-white", "Recent Scans"));
  head.append(titleGroup);

  const viewAll = el("button", "btn-ghost btn-ghost-accent px-2.5 py-1 text-xs font-semibold");
  viewAll.type = "button";
  viewAll.append(el("span", "", "View all"), icon("arrow-right", "tl-icon tl-arrow-icon h-3.5 w-3.5"));
  viewAll.addEventListener("click", onViewAll);
  head.append(viewAll);
  card.append(head);

  const list = el("div", "mt-3 divide-y divide-[#E2E8F0] dark:divide-slate-800");
  for (const item of history.slice(0, 3)) {
    const row = el("button", "tl-scan-row flex w-full items-center justify-between gap-3 rounded-xl px-2.5 py-2.5 text-left hover:bg-[#F8FAFC] dark:hover:bg-slate-800/50");
    row.type = "button";
    const left = el("div", "min-w-0");
    left.append(
      el("p", "truncate text-sm font-medium text-[#0F172A] dark:text-slate-100", item.preview),
      el("p", "mt-0.5 font-mono text-[11px] text-[#64748B] dark:text-slate-400", `${item.scanType} · ${formatTime(item.timestamp)}`),
    );
    const meta = RISK_META[item.riskLabel] || RISK_META.Low;
    const pill = el("span", `shrink-0 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${meta.badge}`, `${item.riskLabel} · ${item.score}`);
    row.append(left, pill);
    row.addEventListener("click", () => onOpenScan(item));
    list.append(row);
  }
  card.append(list);
  container.append(card);
}

export function renderRecentScansView(container, history, { onOpenScan, onClearHistory, onGoAnalyze }) {
  clear(container);

  const header = el("div", "tl-page-enter flex flex-col gap-3 border-b border-[#E2E8F0]/70 pb-5 sm:flex-row sm:items-end sm:justify-between dark:border-slate-800/80");
  const titleBox = el("div");
  titleBox.append(
    el("h1", "font-display text-2xl font-bold tracking-[-0.025em] text-[#0F172A] dark:text-white", "Recent Scans"),
    el("p", "mt-1 text-sm text-[#64748B] dark:text-slate-400", "Temporary scan history stored only in this browser tab's sessionStorage."),
  );
  header.append(titleBox);

  if (history.length > 0) {
    const clearBtn = el("button", "btn-destructive w-fit px-3.5 py-2 text-xs");
    clearBtn.type = "button";
    clearBtn.append(icon("trash-2", "tl-icon h-3.5 w-3.5"), el("span", "", "Clear history"));
    clearBtn.addEventListener("click", onClearHistory);
    header.append(clearBtn);
  }
  container.append(header);

  if (history.length === 0) {
    const empty = el("div", "tl-card-enter tl-stagger-1 rounded-2xl border border-[#E2E8F0] bg-white p-10 text-center shadow-card dark:border-slate-800 dark:bg-slate-900");
    const iconBox = el("div", "mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-emerald-600/15 bg-emerald-50 text-[#059669] dark:border-emerald-500/25 dark:bg-emerald-950/60 dark:text-emerald-400");
    iconBox.append(icon("history", "h-6 w-6"));
    empty.append(
      iconBox,
      el("h2", "mt-4 font-display text-base font-semibold text-[#0F172A] dark:text-white", "No scans in this session yet"),
      el("p", "mx-auto mt-1 max-w-md text-sm text-[#64748B] dark:text-slate-400", "Analyze a message, URL, or IP address to inspect it and reopen past results here."),
    );
    const goBtn = el("button", "btn-primary mt-5 px-4 py-2 text-sm");
    goBtn.type = "button";
    goBtn.append(icon("search", "tl-icon tl-search-icon h-4 w-4"), el("span", "", "Analyze a threat"));
    goBtn.addEventListener("click", onGoAnalyze);
    empty.append(goBtn);
    container.append(empty);
    return;
  }

  const listCard = el("div", "tl-card-enter tl-stagger-1 overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-card dark:border-slate-800 dark:bg-slate-900");
  const list = el("div", "divide-y divide-[#E2E8F0] dark:divide-slate-800");
  for (const item of history) {
    const row = el("button", "tl-scan-row flex w-full flex-col gap-3 p-4 text-left hover:bg-[#F8FAFC] sm:flex-row sm:items-center sm:justify-between dark:hover:bg-slate-800/50");
    row.type = "button";

    const left = el("div", "min-w-0 flex-1");
    left.append(
      el("p", "truncate text-sm font-medium text-[#0F172A] dark:text-white", item.preview),
      el("div", "mt-1 flex flex-wrap items-center gap-2 font-mono text-[11px] text-[#64748B] dark:text-slate-400", `${item.scanType} · ${formatTime(item.timestamp)}`),
    );

    const right = el("div", "flex shrink-0 items-center gap-2.5");
    const meta = RISK_META[item.riskLabel] || RISK_META.Low;
    right.append(
      el("span", `rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badge}`, item.riskLabel),
      el("span", "font-mono text-sm font-bold tabular-nums text-[#0F172A] dark:text-white", `${item.score}/100`),
      el("span", "text-xs font-semibold text-[#059669] dark:text-emerald-400", "Open →"),
    );

    row.append(left, right);
    row.addEventListener("click", () => onOpenScan(item));
    list.append(row);
  }
  listCard.append(list);
  container.append(listCard);
}

export function renderLearnView(container, { onTrySample }) {
  clear(container);

  const header = el("div", "tl-page-enter border-b border-[#E2E8F0]/70 pb-5 dark:border-slate-800/80");
  header.append(
    el("h1", "font-display text-2xl font-bold tracking-[-0.025em] text-[#0F172A] dark:text-white", "Learn About Threats"),
    el("p", "mt-1 text-sm text-[#64748B] dark:text-slate-400", "Short, plain-English guides to the common scam signals ThreatLens checks."),
  );
  container.append(header);

  const grid = el("div", "grid gap-4 md:grid-cols-2 lg:grid-cols-3");
  THREAT_TOPICS.forEach((topic, idx) => {
    const stagger = `tl-stagger-${Math.min(idx + 1, 6)}`;
    const card = el("article", `tl-card-enter ${stagger} tl-interactive flex flex-col justify-between rounded-[14px] border border-[#E2E8F0] bg-white p-5 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-600/30 hover:shadow-elevated dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-500/35`);
    const top = el("div");
    const iconBox = el("div", "tl-icon-badge tl-icon flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-600/15 bg-emerald-50 text-[#059669] dark:border-emerald-500/25 dark:bg-emerald-950/60 dark:text-emerald-400");
    iconBox.append(icon(topic.icon, "h-5 w-5"));
    top.append(
      iconBox,
      el("h2", "mt-4 font-display text-[15px] font-semibold text-[#0F172A] dark:text-white", topic.title),
      el("p", "mt-2 text-sm leading-relaxed text-[#64748B] dark:text-slate-400", topic.body),
    );
    const tip = el("div", "mt-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs leading-relaxed text-[#0F172A] dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300");
    tip.append(el("span", "font-semibold text-[#059669] dark:text-emerald-400", "Safety tip: "), topic.tip);
    card.append(top, tip);
    grid.append(card);
  });
  container.append(grid);

  const cta = el("div", "tl-card-enter tl-stagger-4 flex flex-col gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-card sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900");
  const ctaText = el("div");
  ctaText.append(
    el("h3", "font-display text-sm font-semibold text-[#0F172A] dark:text-white", "See these checks in action"),
    el("p", "mt-0.5 text-xs text-[#64748B] dark:text-slate-400", "Run a built-in phishing example in the ThreatLens analyzer."),
  );
  const btn = el("button", "btn-primary w-fit px-4 py-2 text-xs");
  btn.type = "button";
  btn.append(icon("sparkles", "tl-icon h-3.5 w-3.5"), el("span", "", "Try Phishing Sample"));
  btn.addEventListener("click", onTrySample);
  cta.append(ctaText, btn);
  container.append(cta);
}

export function renderHowItWorksView(container, { onGoAnalyze }) {
  clear(container);

  const header = el("div", "tl-page-enter border-b border-[#E2E8F0]/70 pb-5 dark:border-slate-800/80");
  header.append(
    el("h1", "font-display text-2xl font-bold tracking-[-0.025em] text-[#0F172A] dark:text-white", "How ThreatLens Works"),
    el("p", "mt-1 text-sm text-[#64748B] dark:text-slate-400", "Deterministic rules decide every risk score; optional AI only explains the findings in plain English."),
  );
  container.append(header);

  const steps = [
    ["01", "Safe Text Inspection", "lock", "Your input is sent over HTTPS to POST /api/chat. ThreatLens never visits links, downloads files, or executes scripts."],
    ["02", "Rule-Based Scoring Engine", "cpu", "Dedicated rules extract URLs and IPv4 addresses, detect look-alike brands, check credential or KYC requests, flag urgency, and catch prize/QR/payment scams."],
    ["03", "Secret Redaction & Fencing", "shield-check", "Before any optional AI call, pasted keys, tokens, or card numbers are redacted and user text is isolated inside <untrusted_input> tags."],
    ["04", "AI Explanation or Demo Fallback", "sparkles", "When configured, Gemini explains the score in plain English. If no key is set or an error occurs, ThreatLens clearly displays a labelled demo explanation."],
  ];

  const grid = el("div", "grid gap-4 md:grid-cols-2");
  steps.forEach(([num, title, ic, desc], idx) => {
    const card = el("div", `tl-card-enter tl-stagger-${idx + 1} tl-interactive rounded-[14px] border border-[#E2E8F0] bg-white p-5 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-600/30 hover:shadow-elevated dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-500/35`);
    const top = el("div", "flex items-center justify-between");
    const left = el("div", "flex items-center gap-2.5");
    const iconBox = el("span", "tl-icon-badge tl-icon flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-600/15 bg-emerald-50 text-[#059669] dark:border-emerald-500/25 dark:bg-emerald-950/60 dark:text-emerald-400");
    iconBox.append(icon(ic, "h-4 w-4"));
    left.append(iconBox, el("h2", "font-display text-sm font-semibold text-[#0F172A] dark:text-white", title));
    top.append(left, el("span", "font-mono text-xs font-bold text-[#059669] dark:text-emerald-400", num));
    card.append(top, el("p", "mt-3 text-sm leading-relaxed text-[#64748B] dark:text-slate-400", desc));
    grid.append(card);
  });
  container.append(grid);

  const btn = el("button", "btn-primary px-4 py-2 text-sm");
  btn.type = "button";
  btn.append(icon("search", "tl-icon tl-search-icon h-4 w-4"), el("span", "", "Back to Analyzer"));
  btn.addEventListener("click", onGoAnalyze);
  container.append(btn);
}

export function renderSettingsView(container, state, { onToggleTheme, onToggleExpandTech, onClearHistory, onRefreshHealth }) {
  clear(container);

  const header = el("div", "tl-page-enter border-b border-[#E2E8F0]/70 pb-5 dark:border-slate-800/80");
  header.append(
    el("h1", "font-display text-2xl font-bold tracking-[-0.025em] text-[#0F172A] dark:text-white", "Settings"),
    el("p", "mt-1 text-sm text-[#64748B] dark:text-slate-400", "Manage local browser preferences and inspect backend connection status."),
  );
  container.append(header);

  const card = el("div", "tl-card-enter tl-stagger-1 divide-y divide-[#E2E8F0] rounded-2xl border border-[#E2E8F0] bg-white shadow-card dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900");

  // Theme row
  const row1 = el("div", "flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between");
  const r1Text = el("div");
  r1Text.append(
    el("p", "text-sm font-semibold text-[#0F172A] dark:text-white", "Appearance"),
    el("p", "text-xs text-[#64748B] dark:text-slate-400", "Default is the ThreatLens light theme; switch anytime."),
  );
  const themeBtn = el("button", "btn-secondary w-fit px-3.5 py-2 text-xs font-semibold");
  themeBtn.type = "button";
  themeBtn.append(icon(state.prefs.theme === "dark" ? "sun" : "moon", "tl-icon h-3.5 w-3.5"), el("span", "", state.prefs.theme === "dark" ? "Switch to Light" : "Switch to Dark"));
  themeBtn.addEventListener("click", onToggleTheme);
  row1.append(r1Text, themeBtn);

  // Expand technical details row
  const row2 = el("div", "flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between");
  const r2Text = el("div");
  r2Text.append(
    el("p", "text-sm font-semibold text-[#0F172A] dark:text-white", "Expand technical details by default"),
    el("p", "text-xs text-[#64748B] dark:text-slate-400", "Automatically open the rule ID and indicator table after each scan."),
  );
  const techBtn = el("button", "btn-secondary w-fit px-3.5 py-2 text-xs font-semibold", state.prefs.expandTechnical ? "Enabled" : "Disabled");
  techBtn.type = "button";
  techBtn.addEventListener("click", onToggleExpandTech);
  row2.append(r2Text, techBtn);

  // Clear history row
  const row3 = el("div", "flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between");
  const r3Text = el("div");
  r3Text.append(
    el("p", "text-sm font-semibold text-[#0F172A] dark:text-white", "Session scan history"),
    el("p", "text-xs text-[#64748B] dark:text-slate-400", `${state.history.length} scan(s) stored in this browser tab's sessionStorage.`),
  );
  const clearBtn = el("button", "btn-destructive w-fit px-3.5 py-2 text-xs");
  clearBtn.type = "button";
  clearBtn.append(icon("trash-2", "tl-icon h-3.5 w-3.5"), el("span", "", "Clear session history"));
  clearBtn.addEventListener("click", onClearHistory);
  row3.append(r3Text, clearBtn);

  // System status row
  const row4 = el("div", "flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between");
  const r4Text = el("div");
  const healthDetail = state.health
    ? `Status: ${state.health.status} · Mode: ${state.health.llm_mode} · Provider: ${state.health.provider}`
    : "Unable to reach /health endpoint.";
  r4Text.append(
    el("p", "text-sm font-semibold text-[#0F172A] dark:text-white", "Backend Health (/health)"),
    el("p", "font-mono text-xs text-[#64748B] dark:text-slate-400", healthDetail),
  );
  const refreshBtn = el("button", "btn-secondary w-fit px-3.5 py-2 text-xs font-semibold");
  refreshBtn.type = "button";
  refreshBtn.append(icon("activity", "tl-icon h-3.5 w-3.5"), el("span", "", "Refresh status"));
  refreshBtn.addEventListener("click", onRefreshHealth);
  row4.append(r4Text, refreshBtn);

  card.append(row1, row2, row3, row4);
  container.append(card);
}
