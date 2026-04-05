"use client";
import type { KBStats } from "@/types";

const DOMAIN_COLORS: Record<string, string> = {
  AWS: "#E8872A", Databricks: "#E0527A", Kubernetes: "#4A8AC4",
  Azure: "#6A8ED0", "AI/ML": "#9070F0", DevOps: "#38B89A",
  Architecture: "#E0A030", Personal: "#60A870", Other: "#888892",
};

function StatCard({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div
      style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", padding: "0.875rem 1.25rem", minWidth: 0, flex: "1 1 0", transition: "all 0.2s cubic-bezier(0.16,1,0.3,1)" }}
      onMouseEnter={e => { const el = e.currentTarget as HTMLDivElement; el.style.borderColor = "var(--border-2)"; el.style.transform = "translateY(-2px)"; el.style.boxShadow = "0 6px 20px rgba(0,0,0,0.12)"; }}
      onMouseLeave={e => { const el = e.currentTarget as HTMLDivElement; el.style.borderColor = "var(--border)"; el.style.transform = "translateY(0)"; el.style.boxShadow = "none"; }}
    >
      <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 9, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--faint)", marginBottom: 6 }}>{label}</div>
      <div style={{ fontFamily: "'Instrument Serif', serif", fontSize: "1.8rem", fontWeight: 400, color: "var(--ink)", lineHeight: 1, marginBottom: sub ? 4 : 0 }}>{value}</div>
      {sub && <div style={{ fontSize: 11, color: "var(--faint)", fontWeight: 300 }}>{sub}</div>}
    </div>
  );
}

export function StatsBar({ stats }: { stats: KBStats }) {
  if (stats.total === 0) return null;

  const topDomain = stats.byDomain[0];

  return (
    <div className="animate-rise" style={{ display: "flex", gap: 10, marginBottom: "2rem", flexWrap: "wrap" }}>
      <StatCard label="Total saved"   value={stats.total}     sub={`${stats.byDomain.length} domain${stats.byDomain.length !== 1 ? "s" : ""}`} />
      <StatCard label="This week"     value={stats.thisWeek}  sub={stats.thisWeek === 0 ? "nothing yet" : "articles"} />
      <StatCard label="This month"    value={stats.thisMonth} sub="last 30 days" />

      {/* Top domain */}
      {topDomain && (
        <div
      style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", padding: "0.875rem 1.25rem", minWidth: 0, flex: "1 1 0", transition: "all 0.2s cubic-bezier(0.16,1,0.3,1)" }}
      onMouseEnter={e => { const el = e.currentTarget as HTMLDivElement; el.style.borderColor = "var(--border-2)"; el.style.transform = "translateY(-2px)"; el.style.boxShadow = "0 6px 20px rgba(0,0,0,0.12)"; }}
      onMouseLeave={e => { const el = e.currentTarget as HTMLDivElement; el.style.borderColor = "var(--border)"; el.style.transform = "translateY(0)"; el.style.boxShadow = "none"; }}
    >
          <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 9, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--faint)", marginBottom: 6 }}>Most saved</div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
            <span style={{ width: 8, height: 8, borderRadius: "50%", flexShrink: 0, background: DOMAIN_COLORS[topDomain.domain] ?? DOMAIN_COLORS.Other }} />
            <span style={{ fontFamily: "'Instrument Serif', serif", fontSize: "1.4rem", fontWeight: 400, color: "var(--ink)", lineHeight: 1 }}>{topDomain.domain}</span>
          </div>
          <div style={{ fontSize: 11, color: "var(--faint)", fontWeight: 300 }}>{topDomain.total} articles</div>
        </div>
      )}

      {/* Domain breakdown bar */}
      <div
        style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", padding: "0.875rem 1.25rem", flex: "2 1 0", minWidth: 180, transition: "all 0.2s cubic-bezier(0.16,1,0.3,1)" }}
        onMouseEnter={e => { const el = e.currentTarget as HTMLDivElement; el.style.borderColor = "var(--border-2)"; el.style.transform = "translateY(-2px)"; el.style.boxShadow = "0 6px 20px rgba(0,0,0,0.12)"; }}
        onMouseLeave={e => { const el = e.currentTarget as HTMLDivElement; el.style.borderColor = "var(--border)"; el.style.transform = "translateY(0)"; el.style.boxShadow = "none"; }}
      >
        <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 9, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--faint)", marginBottom: 10 }}>Breakdown</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
          {stats.byDomain.map(({ domain, total }) => {
            const pct = Math.round((total / stats.total) * 100);
            const col = DOMAIN_COLORS[domain] ?? DOMAIN_COLORS.Other;
            return (
              <div key={domain} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 9, color: "var(--faint)", minWidth: 70, textOverflow: "ellipsis", overflow: "hidden", whiteSpace: "nowrap" }}>{domain}</span>
                <div style={{ flex: 1, height: 4, borderRadius: 2, background: "var(--raised)", overflow: "hidden" }}>
                  <div style={{ width: `${pct}%`, height: "100%", background: col, borderRadius: 2, transition: "width 0.6s ease" }} />
                </div>
                <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 9, color: "var(--faint)", minWidth: 20, textAlign: "right" }}>{total}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
