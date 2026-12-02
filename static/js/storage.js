const HISTORY_KEY = "threatlens.recent_scans.v1";
const PREFS_KEY = "threatlens.preferences.v1";
const MAX_HISTORY = 25;

const DEFAULT_PREFS = {
  theme: "light",
  expandTechnical: false,
};

export function loadHistory() {
  try {
    const raw = sessionStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveScan(entry) {
  const current = loadHistory().filter((item) => item.id !== entry.id);
  const next = [entry, ...current].slice(0, MAX_HISTORY);
  try {
    sessionStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors in restricted browsers.
  }
  return next;
}

export function clearHistory() {
  try {
    sessionStorage.removeItem(HISTORY_KEY);
  } catch {
    // Ignore storage errors.
  }
  return [];
}

export function loadPrefs() {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function savePrefs(prefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors.
  }
}

