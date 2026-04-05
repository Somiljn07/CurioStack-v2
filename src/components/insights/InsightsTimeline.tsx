"use client";
import * as React from "react";
import type { KBStats, TimelinePoint } from "@/types";

function ActivityGrid({ timeline }: { timeline: TimelinePoint[] }) {
  const [tooltip, setTooltip] = React.useState<{ date: string; saved: number; read: number; x: number; y: number } | null>(null);
  const maxSaved = Math.max(...timeline.map(t => t.saved), 1);

  const weeks: TimelinePoint[][] = [];
  let current: TimelinePoint[] = [];
  for (const point of timeline) {
    current.push(point);
    if (current.length === 7) { weeks.push(current); current = []; }
  }
  if (current.length > 0) weeks.push(current);

  function getIntensity(saved: number): string {
    if (saved === 0) return "var(--raised)";
    const pct = saved / maxSaved;
    if (pct < 0.25) return "rgba(168,184,154,0.25)";
    if (pct < 0.5)  return "rgba(168,184,154,0.5)";
    if (pct < 0.75) return "rgba(168,184,154,0.75)";
    return "var(--accent)";
  }

  function formatDate(d: string) {
    const dt = new Date(d + "T00:00:00");
    return dt.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  }

  return (
    <div className="timeline-grid" style={{ position: "relative" }}>
      <div style={{ display: "flex", gap: 3, overflowX: "auto", paddingBottom: 8 }}>
        {weeks.map((week, wi) => (
          <div key={wi} style={{ display: "flex", flexDirection: "column", gap: 3 }}>
            {week.map((day) => (
              <div
                key={day.date}
                style={{
                  width: 12, height: 12, borderRadius: 2,
                  background: getIntensity(day.saved),
                  transition: "transform 0.1s, box-shadow 0.1s",
                  cursor: day.saved > 0 || day.read > 0 ? "pointer" : "default",
                  flexShrink: 0,
                }}
                onMouseEnter={e => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const parent = e.currentTarget.closest(".timeline-grid")?.getBoundingClientRect();
                  if (day.saved > 0 || day.read > 0) {
                    (e.currentTarget as HTMLDivElement).style.transform = "scale(1.5)";
                    (e.currentTarget as HTMLDivElement).style.boxShadow = "0 0 6px var(--accent)";
                    setTooltip({ date: day.date, saved: day.saved, read: day.read, x: rect.left - (parent?.left ?? 0), y: rect.top - (parent?.top ?? 0) });
                  }
                }}
                onMouseLeave={e => {
                  (e.currentTarget as HTMLDivElement).style.transform = "scale(1)";
                  (e.currentTarget as HTMLDivElement).style.boxShadow = "none";
                  setTooltip(null);
                }}
              />
            ))}
          </div>
        ))}
      </div>

      {/* Tooltip */}
      {tooltip && (
        <div style={{
          position: "absolute",
          top: Math.max(0, tooltip.y - 52),
          left: Math.min(tooltip.x, 280),
          background: "var(--raised)",
          border: "1px solid var(--border-2)",
          borderRadius: "var(--radius-md)",
          padding: "7px 11px",
          pointerEvents: "none",
          zIndex: 10,
          boxShadow: "0 4px 16px rgba(0,0,0,0.2)",
          whiteSpace: "nowrap",
        }}>
          <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: "var(--muted)", marginBottom: 4 }}>{formatDate(tooltip.date)}</div>
          <div style={{ display: "flex", gap: 12 }}>
            <span style={{ fontSize: 11, color: "var(--faint)", fontFamily: "'JetBrains Mono', monospace" }}>
              <span style={{ color: "var(--ink)", fontWeight: 500 }}>{tooltip.saved}</span> saved
            </span>
            <span style={{ fontSize: 11, color: "var(--faint)", fontFamily: "'JetBrains Mono', monospace" }}>
              <span style={{ color: "var(--accent)", fontWeight: 500 }}>{tooltip.read}</span> read
            </span>
          </div>
        </div>
      )}

      <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 8 }}>
        <span style={{ fontSize: 10, color: "var(--faint)", fontFamily: "'JetBrains Mono', monospace" }}>less</span>
        {["var(--raised)", "rgba(168,184,154,0.25)", "rgba(168,184,154,0.5)", "rgba(168,184,154,0.75)", "var(--accent)"].map((bg, i) => (
          <div key={i} style={{ width: 12, height: 12, borderRadius: 2, background: bg }} />
        ))}
        <span style={{ fontSize: 10, color: "var(--faint)", fontFamily: "'JetBrains Mono', monospace" }}>more</span>
      </div>
    </div>
  );
}

function StatCard({ label, value, sub, color }: { label: string; value: string | number; sub?: string; color?: string }) {
  return (
    <div
      style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", padding: "1rem 1.25rem", flex: "1 1 0", minWidth: 0, transition: "all 0.2s cubic-bezier(0.16,1,0.3,1)", cursor: "default" }}
      onMouseEnter={e => { const el = e.currentTarget as HTMLDivElement; el.style.borderColor = "var(--border-2)"; el.style.transform = "translateY(-2px)"; el.style.boxShadow = "0 6px 20px rgba(0,0,0,0.12)"; }}
      onMouseLeave={e => { const el = e.currentTarget as HTMLDivElement; el.style.borderColor = "var(--border)"; el.style.transform = "translateY(0)"; el.style.boxShadow = "none"; }}
    >
      <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 9, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--faint)", marginBottom: 8 }}>{label}</div>
      <div style={{ fontFamily: "'Instrument Serif', serif", fontSize: "2rem", fontWeight: 400, color: color ?? "var(--ink)", lineHeight: 1, marginBottom: sub ? 4 : 0 }}>{value}</div>
      {sub && <div style={{ fontSize: 11, color: "var(--faint)", fontWeight: 300 }}>{sub}</div>}
    </div>
  );
}

function MonthlyBar({ timeline }: { timeline: TimelinePoint[] }) {
  // Group by month
  const byMonth: Record<string, { saved: number; read: number }> = {};
  for (const t of timeline) {
    const month = t.date.slice(0, 7);
    if (!byMonth[month]) byMonth[month] = { saved: 0, read: 0 };
    byMonth[month].saved += t.saved;
    byMonth[month].read  += t.read;
  }

  const months = Object.entries(byMonth).slice(-6);
  const maxVal = Math.max(...months.map(([, v]) => v.saved), 1);
  const monthNames = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

  return (
    <div>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 8, height: 100 }}>
        {months.map(([month, val]) => {
          const savedH = Math.max(4, (val.saved / maxVal) * 90);
          const readH  = Math.max(0, (val.read  / maxVal) * 90);
          const [y, m] = month.split("-");
          const label  = monthNames[parseInt(m) - 1] + " '" + y.slice(2);
          return (
            <div key={month} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
              <div style={{ width: "100%", display: "flex", flexDirection: "column", justifyContent: "flex-end", height: 90, gap: 2 }}>
                <div title={`${val.read} read`} style={{ width: "100%", height: readH, background: "var(--accent)", borderRadius: "2px 2px 0 0", opacity: 0.6 }} />
                <div title={`${val.saved} saved`} style={{ width: "100%", height: Math.max(0, savedH - readH), background: "var(--border-2)", borderRadius: val.read === 0 ? "2px 2px 0 0" : "0" }} />
              </div>
              <span style={{ fontSize: 9, color: "var(--faint)", fontFamily: "'JetBrains Mono', monospace", textAlign: "center" }}>{label}</span>
            </div>
          );
        })}
      </div>
      <div style={{ display: "flex", gap: 12, marginTop: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
          <div style={{ width: 10, height: 10, background: "var(--border-2)", borderRadius: 1 }} />
          <span style={{ fontSize: 10, color: "var(--faint)", fontFamily: "'JetBrains Mono', monospace" }}>saved</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
          <div style={{ width: 10, height: 10, background: "var(--accent)", borderRadius: 1, opacity: 0.6 }} />
          <span style={{ fontSize: 10, color: "var(--faint)", fontFamily: "'JetBrains Mono', monospace" }}>read/actioned</span>
        </div>
      </div>
    </div>
  );
}

export function InsightsTimeline({ stats }: { stats: KBStats }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "2.5rem" }}>

      {/* Stat cards */}
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <StatCard label="Total saved"   value={stats.total}          sub={`across all time`} />
        <StatCard label="Unread"        value={stats.unread}         sub="waiting to explore"   color={stats.unread > 10 ? "var(--accent)" : "var(--ink)"} />
        <StatCard label="Read rate"     value={`${stats.readRate}%`} sub={`${stats.total - stats.unread} of ${stats.total}`} />
        <StatCard label="This month"    value={stats.thisMonth}      sub="articles saved" />
        <StatCard label="Active topics" value={stats.activeTopics}   sub="distinct services" />
      </div>

      {/* Monthly bar chart */}
      <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", padding: "1.5rem", transition: "border-color 0.2s" }}
        onMouseEnter={e => (e.currentTarget.style.borderColor = "var(--border-2)")}
        onMouseLeave={e => (e.currentTarget.style.borderColor = "var(--border)")}>
        <p style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 9, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--faint)", marginBottom: "1.25rem" }}>Monthly activity</p>
        <MonthlyBar timeline={stats.timeline} />
      </div>

      {/* Activity grid */}
      <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", padding: "1.5rem", transition: "border-color 0.2s" }}
        onMouseEnter={e => (e.currentTarget.style.borderColor = "var(--border-2)")}
        onMouseLeave={e => (e.currentTarget.style.borderColor = "var(--border)")}>
        <p style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 9, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--faint)", marginBottom: "1.25rem" }}>Daily saves — last 90 days</p>
        <ActivityGrid timeline={stats.timeline} />
      </div>
    </div>
  );
}
