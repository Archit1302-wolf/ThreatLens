import { el } from "./dom.js";
import { icon } from "./icons.js";

const TOAST_STYLES = {
  success: {
    wrap: "border-emerald-200 bg-white text-[#0F172A] dark:border-emerald-800/70 dark:bg-slate-900 dark:text-slate-100",
    iconBox: "bg-emerald-50 text-[#059669] dark:bg-emerald-950/70 dark:text-emerald-400",
    iconName: "check-circle",
  },
  info: {
    wrap: "border-[#E2E8F0] bg-white text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100",
    iconBox: "bg-slate-100 text-[#0F172A] dark:bg-slate-800 dark:text-slate-200",
    iconName: "sparkles",
  },
  error: {
    wrap: "border-red-200 bg-white text-[#0F172A] dark:border-red-900/70 dark:bg-slate-900 dark:text-slate-100",
    iconBox: "bg-red-50 text-[#DC2626] dark:bg-red-950/70 dark:text-red-400",
    iconName: "alert-octagon",
  },
};

export function showToast(message, variant = "success", durationMs = 2400) {
  const container = document.querySelector("#toast-container");
  if (!container) return;

  const style = TOAST_STYLES[variant] || TOAST_STYLES.info;
  const toast = el(
    "div",
    `tl-toast pointer-events-auto flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-medium shadow-elevated ${style.wrap}`,
  );
  toast.setAttribute("role", "status");

  const badge = el("span", `flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${style.iconBox}`);
  badge.append(icon(style.iconName, "h-3.5 w-3.5 tl-check-pop"));
  toast.append(badge, el("span", "leading-snug", message));

  container.append(toast);

  // Keep toast stack compact
  while (container.children.length > 3) {
    container.firstElementChild?.remove();
  }

  setTimeout(() => {
    toast.dataset.leaving = "true";
    setTimeout(() => toast.remove(), 200);
  }, durationMs);
}

