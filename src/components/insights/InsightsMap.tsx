"use client";
import { useState } from "react";
import type { DomainStat, ServiceStat, Entry } from "@/types";

const DOMAIN_COLORS: Record<string, string> = {
  AWS: "#E8872A", Databricks: "#E0527A", Kubernetes: "#4A8AC4",
  Azure: "#6A8ED0", "AI/ML": "#9070F0", DevOps: "#38B89A",
  Architecture: "#E0A030", Personal: "#60A870", Other: "#888892",
};

const UPDATE_COLORS: Record<string, string> = {
  "New Feature": "#38B89A", "Deprecation": "#E8872A",
  "Breaking Change": "#E0527A", "Best Practice": "#4A8AC4",
  "Tutorial": "#9070F0", "Architecture": "#E0A030",
  "Announcement": "#60A870", "Other": "#888892",
};

function ServiceCard({ stat, onSelect }: { stat: ServiceStat; onSelect: (s: ServiceStat) => void }) {
  const col       = DOMAIN_COLORS[stat.domain] ?? DOMAIN_COLORS.Other;
  const unreadPct = stat.total > 0 ? (stat.unread / stat.total) * 100 : 0;
  const allDone   = stat.unread === 0;

  return (
    <div
      onClick={() => onSelect(stat)}
      style={{
        background: "var(--surface)",
        borderTop: `3px solid ${col}`,
        borderRight: "1px solid var(--border)",
        borderBottom: "1px solid var(--border)",
        borderLeft: "1px solid var(--border)",
        borderRadius: "var(--radius-lg)", padding: "1rem 1.25rem",
        cursor: "pointer", transition: "all 0.2s cubic-bezier(0.16,1,0.3,1)",
        position: "relative",
      }}
      onMouseEnter={e => {
        const el = e.currentTarget as HTMLDivElement;
        el.style.borderRightColor = col + "60";
        el.style.borderBottomColor = col + "60";
        el.style.borderLeftColor = col + "60";
        el.style.transform = "translateY(-3px)";
        el.style.boxShadow = `0 8px 24px rgba(0,0,0,0.15), 0 0 0 1px ${col}20`;
      }}
      onMouseLeave={e => {
        const el = e.currentTarget as HTMLDivElement;
        el.style.borderRightColor = "var(--border)";
        el.style.borderBottomColor = "var(--border)";
        el.style.borderLeftColor = "var(--border)";
        el.style.transform = "translateY(0)";
        el.style.boxShadow = "none";
      }}
    >

      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8, marginBottom: 10 }}>
        <span style={{ fontFamily: "'Instrument Serif', serif", fontSize: "1rem", color: "var(--ink)", lineHeight: 1.2, flex: 1 }}>
          {stat.service}
        </span>
        {allDone ? (
          <span style={{ fontSize: 10, color: "#38B89A", fontFamily: "'JetBrains Mono', monospace", flexShrink: 0 }}>✓ all read</span>
        ) : (
          <span style={{ fontSize: 10, color: col, fontFamily: "'JetBrains Mono', monospace", fontWeight: 500, flexShrink: 0 }}>
            {stat.unread} unread
          </span>
        )}
      </div>

      {/* Progress bar */}
      <div style={{ height: 3, borderRadius: 2, background: "var(--raised)", marginBottom: 10, overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${100 - unreadPct}%`, background: allDone ? "#38B89A" : col, borderRadius: 2, transition: "width 0.6s ease" }} />
      </div>

      {/* Stats row */}
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <span style={{ fontSize: 11, color: "var(--faint)", fontFamily: "'JetBrains Mono', monospace" }}>
          {stat.total} saved
        </span>
        {stat.thisMonth > 0 && (
          <span style={{ fontSize: 11, color: col, fontFamily: "'JetBrains Mono', monospace" }}>
            +{stat.thisMonth} this month
          </span>
        )}
        <span style={{ marginLeft: "auto", fontSize: 10, color: "var(--faint)" }}>→</span>
      </div>
    </div>
  );
}

function ServiceDetail({ stat, onClose }: { stat: ServiceStat; onClose: () => void }) {
  const col = DOMAIN_COLORS[stat.domain] ?? DOMAIN_COLORS.Other;

  const byType = Object.entries(stat.updateTypes).sort((a, b) => b[1] - a[1]);

  return (
    <div style={{
      position: "fixed", top: 56, right: 0, bottom: 0, zIndex: 300,
      width: "min(480px, 100vw)",
      background: "var(--surface)",
      borderLeft: "1px solid var(--border-2)",
      display: "flex", flexDirection: "column",
      overflowY: "auto",
      animation: "sg-slide-in 0.28s cubic-bezier(0.16,1,0.3,1) forwards",
    }}>
      {/* Header */}
      <div style={{ position: "sticky", top: 0, background: "var(--surface)", borderBottom: "1px solid var(--border)", padding: "1.25rem 1.5rem", display: "flex", alignItems: "center", justifyContent: "space-between", zIndex: 1 }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
            <span style={{ width: 8, height: 8, borderRadius: "50%", background: col, display: "inline-block" }} />
            <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: col, letterSpacing: "0.08em", textTransform: "uppercase" }}>{stat.domain}</span>
          </div>
          <h3 style={{ fontFamily: "'Instrument Serif', serif", fontSize: "1.4rem", fontWeight: 400, color: "var(--ink)", letterSpacing: "-0.01em" }}>{stat.service}</h3>
          <p style={{ fontSize: 12, color: "var(--faint)", marginTop: 2 }}>{stat.total} saved · {stat.unread} unread</p>
        </div>
        <button onClick={onClose} style={{ width: 28, height: 28, borderRadius: "50%", background: "var(--raised)", border: "1px solid var(--border)", color: "var(--muted)", fontSize: 16, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}
          onMouseEnter={e => (e.currentTarget.style.color = "var(--ink)")} onMouseLeave={e => (e.currentTarget.style.color = "var(--muted)")}>×</button>
      </div>

      <div style={{ padding: "1.5rem", flex: 1 }}>
        {/* Type breakdown */}
        {byType.length > 0 && (
          <div style={{ marginBottom: "1.5rem" }}>
            <p style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 9, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--faint)", marginBottom: 10 }}>By type</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {byType.map(([type, count]) => (
                <span key={type} style={{ padding: "4px 10px", borderRadius: 100, fontSize: 11, background: `${UPDATE_COLORS[type] ?? "#888"}18`, color: UPDATE_COLORS[type] ?? "var(--muted)", border: `1px solid ${UPDATE_COLORS[type] ?? "#888"}30` }}>
                  {type} · {count}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Articles list */}
        <div>
          <p style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 9, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--faint)", marginBottom: 10 }}>Articles</p>
          <div style={{ display: "flex", flexDirection: "column", gap: 1 }}>
            {stat.entries.map((entry) => (
              <a key={entry.id} href={entry.url || "#"} target="_blank" rel="noopener noreferrer"
                style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: "10px 0", borderBottom: "1px solid var(--border)", textDecoration: "none", transition: "background 0.12s", cursor: entry.url ? "pointer" : "default" }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 400, color: "var(--ink)", lineHeight: 1.35, marginBottom: 3 }}>{entry.title}</div>
                  {entry.oneLine && <div style={{ fontSize: 11, fontWeight: 300, color: "var(--muted)", lineHeight: 1.4 }}>{entry.oneLine}</div>}
                  <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
                    <span style={{ fontSize: 10, color: "var(--faint)", fontFamily: "'JetBrains Mono', monospace" }}>{entry.date}</span>
                    {entry.updateType !== "Other" && <span style={{ fontSize: 10, color: UPDATE_COLORS[entry.updateType] ?? "var(--faint)", fontFamily: "'JetBrains Mono', monospace" }}>{entry.updateType}</span>}
                  </div>
                </div>
                <span style={{ fontSize: 11, color: entry.status === "Done" ? "#38B89A" : entry.status === "To Action" ? "#E8872A" : "var(--faint)", fontFamily: "'JetBrains Mono', monospace", flexShrink: 0, paddingTop: 2 }}>
                  {entry.status === "Done" ? "✓" : entry.status === "To Action" ? "!" : entry.status === "Unread" ? "·" : "~"}
                </span>
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function InsightsMap({ byDomain }: { byDomain: DomainStat[] }) {
  const [selected, setSelected] = useState<ServiceStat | null>(null);

  if (byDomain.length === 0) {
    return (
      <div style={{ textAlign: "center", padding: "4rem 0" }}>
        <p style={{ fontFamily: "'Instrument Serif', serif", fontSize: "1.4rem", color: "var(--ink)", marginBottom: 8 }}>Your knowledge map is empty</p>
        <p style={{ fontSize: 13, color: "var(--faint)" }}>Save your first article to start building your map.</p>
      </div>
    );
  }

  return (
    <div>
      {byDomain.map(domainStat => {
        const col = DOMAIN_COLORS[domainStat.domain] ?? DOMAIN_COLORS.Other;
        return (
          <div key={domainStat.domain} style={{ marginBottom: "2.5rem" }}>
            {/* Domain header */}
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: "1rem", paddingBottom: "0.75rem", borderBottom: "1px solid var(--border)" }}>
              <span style={{ width: 10, height: 10, borderRadius: "50%", background: col, display: "inline-block" }} />
              <h3 style={{ fontFamily: "'Instrument Serif', serif", fontSize: "1.3rem", fontWeight: 400, color: "var(--ink)", letterSpacing: "-0.01em" }}>{domainStat.domain}</h3>
              <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: "var(--faint)", marginLeft: 4 }}>{domainStat.total} items</span>
              {domainStat.unread > 0 && (
                <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: col, marginLeft: 2 }}>{domainStat.unread} unread</span>
              )}
            </div>
            {/* Service cards grid */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 12 }}>
              {domainStat.services.map(svc => (
                <ServiceCard key={svc.service} stat={svc} onSelect={setSelected} />
              ))}
            </div>
          </div>
        );
      })}

      {/* Scrim */}
      {selected && (
        <div onClick={() => setSelected(null)} style={{ position: "fixed", inset: 0, zIndex: 299, background: "rgba(0,0,0,0.2)", backdropFilter: "blur(2px)" }} />
      )}
      {selected && <ServiceDetail stat={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
