const KEY = "kt_url_history";
const MAX = 20;

export function getUrlHistory(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export function addUrlToHistory(url: string): void {
  if (typeof window === "undefined") return;
  try {
    const prev = getUrlHistory().filter(u => u !== url); // deduplicate
    const next = [url, ...prev].slice(0, MAX);
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // localStorage unavailable — silently ignore
  }
}

/**
 * Returns the ISO date string if a URL has been saved before, or null if not.
 * Used to warn the user before submitting a duplicate.
 */
export function getUrlSavedDate(url: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem("kt_url_dates");
    const map: Record<string, string> = raw ? JSON.parse(raw) : {};
    return map[url] ?? null;
  } catch {
    return null;
  }
}

export function recordUrlDate(url: string, date: string): void {
  if (typeof window === "undefined") return;
  try {
    const raw = localStorage.getItem("kt_url_dates");
    const map: Record<string, string> = raw ? JSON.parse(raw) : {};
    map[url] = date;
    // Keep map bounded — remove oldest if over 200 entries
    const keys = Object.keys(map);
    if (keys.length > 200) delete map[keys[0]];
    localStorage.setItem("kt_url_dates", JSON.stringify(map));
  } catch {
    // silently ignore
  }
}
