import { getHealth, postChat } from "./api.js";
import { clear, el } from "./dom.js";
import { hydrateIcons, icon } from "./icons.js";
import { renderErrorCard, renderLoadingCard, renderResults } from "./render.js";
import { SAMPLES, TAB_META } from "./samples.js";
import { clearHistory, loadHistory, loadPrefs, savePrefs, saveScan } from "./storage.js";
import { showToast } from "./toast.js";
import {
  renderHowItWorksView,
  renderLearnView,
  renderOverviewRecent,
  renderRecentScansView,
  renderSettingsView,
} from "./views.js";

const VIEW_META = {
  overview: { breadcrumb: "Workspace / Overview", title: "Security Overview" },
  analyze: { breadcrumb: "Workspace / Analyze", title: "Threat Analyzer" },
  history: { breadcrumb: "Workspace / Recent Scans", title: "Recent Scans" },
  learn: { breadcrumb: "Discover / Learn About Threats", title: "Learn About Threats" },
  "how-it-works": { breadcrumb: "Discover / How It Works", title: "How It Works" },
  settings: { breadcrumb: "Preferences / Settings", title: "Settings" },
};

const SAMPLE_ICON = {
  message: "message-square",
  url: "link",
  ip: "server",
};

const state = {
  view: "overview",
  tab: "message",
  busy: false,
  lastScan: null,
  history: loadHistory(),
  prefs: loadPrefs(),
  health: null,
};

const els = {
  sidebar: document.querySelector("#sidebar"),
  backdrop: document.querySelector("#sidebar-backdrop"),
  openSidebar: document.querySelector("#open-sidebar"),
  closeSidebar: document.querySelector("#close-sidebar"),
  brandLink: document.querySelector("#brand-link"),
  breadcrumb: document.querySelector("#breadcrumb"),
  topbarTitle: document.querySelector("#topbar-title"),
  healthDot: document.querySelector("#health-dot"),
  healthText: document.querySelector("#health-text"),
  healthTextShort: document.querySelector("#health-text-short"),
  workspaceStatusDot: document.querySelector("#workspace-status-dot"),
  workspaceStatusText: document.querySelector("#workspace-status-text"),
  overviewEngineBadge: document.querySelector("#overview-engine-badge"),
  overviewHowLink: document.querySelector("#overview-how-link"),
  helpBtn: document.querySelector("#help-btn"),
  topbarThemeBtn: document.querySelector("#topbar-theme-toggle"),
  topbarThemeIcon: document.querySelector("#topbar-theme-icon"),
  sidebarThemeBtn: document.querySelector("#sidebar-theme-toggle"),
  sidebarThemeIcon: document.querySelector("#sidebar-theme-icon"),
  sidebarThemeLabel: document.querySelector("#sidebar-theme-label"),
  sidebarSessionMeta: document.querySelector("#sidebar-session-meta"),
  historyCount: document.querySelector("#history-count"),
  viewWorkspace: document.querySelector("#view-workspace"),
  overviewHeader: document.querySelector("#overview-header"),
  overviewInfoCards: document.querySelector("#overview-info-cards"),
  overviewSystemStrip: document.querySelector("#overview-system-strip"),
  overviewRecent: document.querySelector("#overview-recent"),
  viewHistory: document.querySelector("#view-history"),
  viewLearn: document.querySelector("#view-learn"),
  viewHowItWorks: document.querySelector("#view-how-it-works"),
  viewSettings: document.querySelector("#view-settings"),
  form: document.querySelector("#chat-form"),
  input: document.querySelector("#message"),
  charCounter: document.querySelector("#char-counter"),
  clearInputBtn: document.querySelector("#clear-input-btn"),
  sendBtn: document.querySelector("#send"),
  sendIcon: document.querySelector("#send-icon"),
  sendLabel: document.querySelector("#send-label"),
  tabIndicator: document.querySelector("#tab-indicator"),
  samples: document.querySelector("#samples"),
  output: document.querySelector("#analysis-output"),
};

function applyTheme(animate = false) {
  const isDark = state.prefs.theme === "dark";
  document.documentElement.classList.toggle("dark", isDark);
  const nextIcon = isDark ? "sun" : "moon";
  els.topbarThemeIcon.replaceChildren(icon(nextIcon, "h-4 w-4"));
  els.sidebarThemeIcon.replaceChildren(icon(nextIcon, "h-4 w-4"));
  els.sidebarThemeLabel.textContent = isDark ? "Dark" : "Light";

  if (animate) {
    for (const host of [els.topbarThemeIcon, els.sidebarThemeIcon]) {
      host.classList.remove("tl-theme-spin");
      void host.offsetWidth;
      host.classList.add("tl-theme-spin");
    }
  }
}

function toggleTheme() {
  state.prefs.theme = state.prefs.theme === "dark" ? "light" : "dark";
  savePrefs(state.prefs);
  applyTheme(true);
  if (state.view === "settings") renderActiveSecondaryView();
}

function openDrawer() {
  els.sidebar.classList.remove("-translate-x-full");
  els.backdrop.classList.remove("hidden");
}

function closeDrawer() {
  els.sidebar.classList.add("-translate-x-full");
  els.backdrop.classList.add("hidden");
}

function updateCharCounter() {
  const len = els.input.value.length;
  els.charCounter.textContent = `${len} / 4000`;
  els.clearInputBtn.disabled = len === 0;
  els.charCounter.classList.toggle("text-[#D97706]", len >= 3600);
}

function updateHistoryBadge() {
  const count = state.history.length;
  els.historyCount.textContent = String(count);
  els.historyCount.classList.toggle("hidden", count === 0);
  if (els.sidebarSessionMeta) {
    els.sidebarSessionMeta.textContent = `${count} scan${count === 1 ? "" : "s"} recorded`;
  }
}

function updateTabIndicator() {
  const activeBtn = document.querySelector(`.tab-btn[data-tab="${state.tab}"]`);
  if (!activeBtn || !els.tabIndicator || activeBtn.offsetWidth === 0) return;
  els.tabIndicator.style.width = `${activeBtn.offsetWidth}px`;
  els.tabIndicator.style.transform = `translateX(${activeBtn.offsetLeft}px)`;
}

function setTab(tabKey) {
  state.tab = TAB_META[tabKey] ? tabKey : "message";
  const meta = TAB_META[state.tab];
  els.input.placeholder = meta.placeholder;
  els.input.rows = meta.rows;
  for (const btn of document.querySelectorAll(".tab-btn")) {
    const active = btn.dataset.tab === state.tab;
    btn.setAttribute("aria-selected", active ? "true" : "false");
    btn.className = active
      ? "tab-btn relative z-10 flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold text-[#0F172A] sm:flex-initial dark:text-white"
      : "tab-btn relative z-10 flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium text-[#64748B] hover:text-[#0F172A] sm:flex-initial dark:text-slate-400 dark:hover:text-white";
  }
  requestAnimationFrame(updateTabIndicator);
}

function renderWorkspaceExtras() {
  const isOverview = state.view === "overview";
  els.overviewHeader.classList.toggle("hidden", !isOverview);
  els.overviewInfoCards.classList.toggle("hidden", !isOverview);
  els.overviewSystemStrip?.classList.toggle("hidden", !isOverview);
  els.overviewRecent.classList.toggle("hidden", !isOverview);
  if (isOverview) {
    renderOverviewRecent(els.overviewRecent, state.history, {
      onOpenScan: reopenScan,
      onViewAll: () => setView("history"),
    });
  }
}

function renderActiveSecondaryView() {
  if (state.view === "history") {
    renderRecentScansView(els.viewHistory, state.history, {
      onOpenScan: reopenScan,
      onClearHistory: handleClearHistory,
      onGoAnalyze: () => setView("analyze"),
    });
  } else if (state.view === "learn") {
    renderLearnView(els.viewLearn, {
      onTrySample: () => {
        const sample = SAMPLES[0];
        setView("analyze");
        runSample(sample);
      },
    });
  } else if (state.view === "how-it-works") {
    renderHowItWorksView(els.viewHowItWorks, {
      onGoAnalyze: () => setView("analyze"),
    });
  } else if (state.view === "settings") {
    renderSettingsView(els.viewSettings, state, {
      onToggleTheme: toggleTheme,
      onToggleExpandTech: () => {
        state.prefs.expandTechnical = !state.prefs.expandTechnical;
        savePrefs(state.prefs);
        renderActiveSecondaryView();
        if (state.lastScan) showScanResult(state.lastScan.response, state.lastScan.meta);
        showToast(
          state.prefs.expandTechnical ? "Technical details will open automatically" : "Technical details collapsed by default",
          "info",
        );
      },
      onClearHistory: handleClearHistory,
      onRefreshHealth: () => refreshHealth(true),
    });
  }
}

function setView(viewKey) {
  state.view = VIEW_META[viewKey] ? viewKey : "overview";
  const meta = VIEW_META[state.view];
  els.breadcrumb.textContent = meta.breadcrumb;
  els.topbarTitle.textContent = meta.title;

  for (const btn of document.querySelectorAll(".nav-item")) {
    const active = btn.dataset.nav === state.view;
    btn.dataset.active = active ? "true" : "false";
    btn.className = active
      ? "nav-item flex w-full items-center justify-between rounded-[10px] bg-emerald-50 px-3 py-2 text-left text-[13.5px] font-semibold text-[#059669] dark:bg-emerald-950/60 dark:text-emerald-400"
      : "nav-item flex w-full items-center justify-between rounded-[10px] px-3 py-2 text-left text-[13.5px] font-medium text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100";
  }

  const isWorkspace = state.view === "overview" || state.view === "analyze";
  els.viewWorkspace.classList.toggle("hidden", !isWorkspace);
  els.viewHistory.classList.toggle("hidden", state.view !== "history");
  els.viewLearn.classList.toggle("hidden", state.view !== "learn");
  els.viewHowItWorks.classList.toggle("hidden", state.view !== "how-it-works");
  els.viewSettings.classList.toggle("hidden", state.view !== "settings");

  renderWorkspaceExtras();
  renderActiveSecondaryView();
  requestAnimationFrame(updateTabIndicator);
  closeDrawer();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function showScanResult(data, meta) {
  state.lastScan = { response: data, meta };
  clear(els.output);
  els.output.append(
    renderResults(data, meta, {
      expandTechnical: state.prefs.expandTechnical,
      onClear: () => {
        state.lastScan = null;
        clear(els.output);
      },
    }),
  );
}

function reopenScan(entry) {
  const tab = Object.keys(TAB_META).find((k) => TAB_META[k].label === entry.scanType) || "message";
  setTab(tab);
  els.input.value = entry.input;
  updateCharCounter();
  setView("analyze");
  showScanResult(entry.response, {
    input: entry.input,
    scanType: entry.scanType,
    timestamp: entry.timestamp,
  });
}

function handleClearHistory() {
  state.history = clearHistory();
  updateHistoryBadge();
  renderWorkspaceExtras();
  renderActiveSecondaryView();
  showToast("Session scan history cleared", "info");
}

function setSendLabel(text) {
  els.sendLabel.textContent = text;
  els.sendLabel.classList.remove("tl-label-swap");
  void els.sendLabel.offsetWidth;
  els.sendLabel.classList.add("tl-label-swap");
}

async function analyzeMessage(message, tabKey = state.tab) {
  if (state.busy) return;
  const scanType = TAB_META[tabKey]?.label || "Message";
  const timestamp = new Date().toISOString();

  state.busy = true;
  els.sendBtn.disabled = true;
  els.sendBtn.dataset.loading = "true";
  els.sendIcon.replaceChildren(icon("loader", "h-4 w-4 animate-spin"));
  setSendLabel("Analyzing...");
  clear(els.output);
  els.output.append(renderLoadingCard());

  try {
    const data = await postChat(message);
    const meta = { input: message, scanType, timestamp };
    showScanResult(data, meta);

    state.history = saveScan({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp,
      scanType,
      preview: message.replace(/\s+/g, " ").trim().slice(0, 90),
      input: message,
      score: data.analysis.score,
      riskLabel: data.analysis.risk_label,
      response: data,
    });
    updateHistoryBadge();
    renderWorkspaceExtras();
  } catch (error) {
    clear(els.output);
    els.output.append(renderErrorCard(error.message, () => analyzeMessage(message, tabKey)));
    showToast("Analysis failed — please check input and retry", "error");
  } finally {
    state.busy = false;
    els.sendBtn.disabled = false;
    delete els.sendBtn.dataset.loading;
    els.sendIcon.replaceChildren(icon("search", "tl-icon tl-search-icon h-4 w-4"));
    setSendLabel("Analyze");
  }
}

function runSample(sample) {
  setTab(sample.tab);
  els.input.value = sample.text;
  updateCharCounter();
  analyzeMessage(sample.text, sample.tab);
}

async function refreshHealth(notify = false) {
  try {
    const info = await getHealth();
    state.health = info;
    const isLive = info.llm_mode === "live";
    els.healthDot.className = "tl-status-halo h-2 w-2 rounded-full bg-[#16A34A]";
    els.healthText.textContent = isLive ? `Operational · AI: ${info.provider}` : "Operational · Demo mode";
    if (els.healthTextShort) els.healthTextShort.textContent = "Online";
    if (els.workspaceStatusDot) els.workspaceStatusDot.className = "tl-status-halo h-2 w-2 rounded-full bg-[#059669] dark:bg-emerald-400";
    els.workspaceStatusText.textContent = isLive ? `Operational (${info.provider})` : "Operational (Demo mode)";
    if (els.overviewEngineBadge) {
      els.overviewEngineBadge.textContent = isLive ? `Live AI · ${info.provider}` : "Demo Mode · Online";
    }
    if (notify) showToast("System status updated", "success");
  } catch {
    state.health = null;
    els.healthDot.className = "h-2 w-2 rounded-full bg-[#DC2626]";
    els.healthText.textContent = "Offline";
    if (els.healthTextShort) els.healthTextShort.textContent = "Offline";
    if (els.workspaceStatusDot) els.workspaceStatusDot.className = "h-2 w-2 rounded-full bg-[#DC2626]";
    els.workspaceStatusText.textContent = "Backend Unreachable";
    if (els.overviewEngineBadge) els.overviewEngineBadge.textContent = "Offline";
    if (notify) showToast("Backend unreachable", "error");
  }
  if (state.view === "settings") renderActiveSecondaryView();
}

function mountSamples() {
  clear(els.samples);
  for (const sample of SAMPLES) {
    const btn = el("button", "btn-chip");
    btn.type = "button";
    btn.dataset.sample = sample.title;
    btn.append(
      icon(SAMPLE_ICON[sample.tab] || "sparkles", "tl-icon h-3.5 w-3.5 text-[#059669] dark:text-emerald-400"),
      el("span", "", sample.title),
    );
    btn.addEventListener("click", () => runSample(sample));
    els.samples.append(btn);
  }
}

function init() {
  hydrateIcons(document);
  applyTheme();
  setTab("message");
  mountSamples();
  updateCharCounter();
  updateHistoryBadge();
  setView("overview");
  refreshHealth(false);

  for (const btn of document.querySelectorAll(".nav-item")) {
    btn.addEventListener("click", () => setView(btn.dataset.nav));
  }
  for (const btn of document.querySelectorAll(".tab-btn")) {
    btn.addEventListener("click", () => setTab(btn.dataset.tab));
  }
  for (const card of document.querySelectorAll("[data-pick-tab]")) {
    card.addEventListener("click", () => {
      setTab(card.dataset.pickTab);
      els.input.focus();
      els.input.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }

  els.overviewHowLink?.addEventListener("click", () => setView("how-it-works"));
  els.brandLink.addEventListener("click", (e) => {
    e.preventDefault();
    setView("overview");
  });
  els.helpBtn.addEventListener("click", () => setView("how-it-works"));
  els.topbarThemeBtn.addEventListener("click", toggleTheme);
  els.sidebarThemeBtn.addEventListener("click", toggleTheme);
  els.openSidebar.addEventListener("click", openDrawer);
  els.closeSidebar.addEventListener("click", closeDrawer);
  els.backdrop.addEventListener("click", closeDrawer);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeDrawer();
  });
  window.addEventListener("resize", updateTabIndicator);

  els.input.addEventListener("input", updateCharCounter);
  els.input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      els.form.requestSubmit();
    }
  });

  els.clearInputBtn.addEventListener("click", () => {
    els.input.value = "";
    updateCharCounter();
    els.input.focus();
  });

  els.form.addEventListener("submit", (e) => {
    e.preventDefault();
    const message = els.input.value.trim();
    if (!message || state.busy) return;
    analyzeMessage(message, state.tab);
  });
}

init();
