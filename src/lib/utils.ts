export function formatDate(dateStr: string): { month: string; day: string } {
  if (!dateStr) return { month: "—", day: "—" };
  const d = new Date(dateStr + "T00:00:00");
  return {
    month: d.toLocaleString("en", { month: "short" }).toUpperCase(),
    day:   String(d.getDate()).padStart(2, "0"),
  };
}

export function stripMarkdown(text: string): string {
  return (text || "")
    .replace(/\*\*(.*?)\*\*/g, "")          // remove **Section Header** entirely
    .replace(/^(What Changed|Why It Matters|Key Points|Action Required)\s*/gm, "") // plaintext headers
    .replace(/^[-•]\s/gm, "")
    .replace(/\n/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export function truncate(str: string, n: number): string {
  return str.length > n ? str.slice(0, n) + "…" : str;
}

export function todayISO(): string {
  return new Date().toISOString().split("T")[0];
}
