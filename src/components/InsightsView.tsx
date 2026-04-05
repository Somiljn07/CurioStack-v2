"use client";
import { useState, useMemo } from "react";
import { InsightsBrief }    from "./insights/InsightsBrief";
import { InsightsMap }      from "./insights/InsightsMap";
import { InsightsTimeline } from "./insights/InsightsTimeline";
import { InsightsGallery }  from "./insights/InsightsGallery";
import { computeStats }     from "@/lib/notion";
import type { Entry } from "@/types";

type InsightsTab = "brief" | "map" | "timeline" | "gallery";

const TABS: { id: InsightsTab; label: string; desc: string }[] = [
  { id: "brief",    label: "Today's Brief",  desc: "What to read today" },
  { id: "map",      label: "Knowledge Map",  desc: "Your domains & services" },
  { id: "timeline", label: "Timeline",       desc: "Activity over time" },
  { id: "gallery",  label: "Gallery",        desc: "Images & diagrams" },
];

interface Props {
  entries:        Entry[];
  profile:        { name: string; primaryDomain: string };
  entriesLoaded?: boolean;  // true once first fetch completes
}

export function InsightsView({ entries, profile, entriesLoaded = false }: Props) {
  const [tab, setTab] = useState<InsightsTab>("brief");
  const stats = useMemo(() => computeStats(entries), [entries]);

  // Show loading spinner while fetch is in progress
  if (!entriesLoaded && entries.length === 0) {
    return (
      <div style={{ maxWidth: "var(--max-w)", margin: "0 auto", padding: "5rem var(--page-px)", textAlign: "center" }}>
        <div style={{ width: 32, height: 32, borderRadius: "50%", border: "2px solid var(--border-2)", borderTopColor: "var(--accent)", display: "inline-block", animation: "spin 0.8s linear infinite", marginBottom: "1.5rem" }} />
        <p style={{ fontSize: 13, fontWeight: 300, color: "var(--faint)" }}>Loading your knowledge base...</p>
      </div>
    );
  }

  // Empty state — only shown when loaded but no entries exist
  if (entriesLoaded && entries.length === 0) {
    return (
      <div style={{ maxWidth: "var(--max-w)", margin: "0 auto", padding: "5rem var(--page-px)", textAlign: "center" }}>
        <div style={{
          width: 72, height: 72, borderRadius: "var(--radius-xl)",
          background: "var(--raised)", border: "1px solid var(--border)",
          display: "flex", alignItems: "center", justifyContent: "center",
          margin: "0 auto 1.75rem", fontSize: 28, color: "var(--faint)",
        }}>◎</div>
        <h2 style={{ fontFamily: "'Instrument Serif', serif", fontSize: "1.8rem", fontWeight: 400, color: "var(--ink)", letterSpacing: "-0.02em", marginBottom: "0.75rem" }}>
          Your Insights start here
        </h2>
        <p style={{ fontSize: 14, fontWeight: 300, color: "var(--muted)", lineHeight: 1.7, marginBottom: "2rem", maxWidth: 460, margin: "0 auto 2rem" }}>
          Save your first articles and this page becomes your personal knowledge radar —
          showing what to read today, how your tech stack is evolving, and what needs your attention.
        </p>
        <div style={{ display: "flex", flexDirection: "column", gap: 12, maxWidth: 360, margin: "0 auto", textAlign: "left" }}>
          {[
            { icon: "◈", title: "Today's Brief",   desc: "Prioritised reading list every morning" },
            { icon: "◉", title: "Knowledge Map",   desc: "Visual overview of your domains and services" },
            { icon: "◷", title: "Timeline",        desc: "Your learning activity over time" },
            { icon: "◫", title: "Gallery",          desc: "Architecture diagrams and saved images" },
          ].map(item => (
            <div key={item.title} style={{ display: "flex", gap: 14, padding: "12px 16px", background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)" }}>
              <span style={{ fontSize: 18, color: "var(--accent)", flexShrink: 0, paddingTop: 1 }}>{item.icon}</span>
              <div>
                <div style={{ fontSize: 13, fontWeight: 500, color: "var(--ink)", marginBottom: 2 }}>{item.title}</div>
                <div style={{ fontSize: 12, fontWeight: 300, color: "var(--muted)" }}>{item.desc}</div>
              </div>
            </div>
          ))}
        </div>
        <p style={{ marginTop: "2.5rem", fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: "var(--accent)", letterSpacing: "0.1em", textTransform: "uppercase" }}>
          Save your first article to unlock →
        </p>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: "var(--max-w)", margin: "0 auto", padding: "3rem var(--page-px) 5rem" }}>

      {/* Page header */}
      <div style={{ marginBottom: "2.5rem" }} className="animate-rise">
        <p style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--accent)", marginBottom: "0.5rem" }}>
          Knowledge Intelligence
        </p>
        <h1 style={{ fontFamily: "'Instrument Serif', serif", fontSize: "clamp(2rem, 4vw, 2.8rem)", fontWeight: 400, color: "var(--ink)", letterSpacing: "-0.025em", lineHeight: 1.05, marginBottom: "0.5rem" }}>
          Insights
        </h1>
        <p style={{ fontSize: 13, fontWeight: 300, color: "var(--faint)" }}>
          {stats.total} items saved · {stats.unread} unread · {stats.activeTopics} active topics this month
        </p>
      </div>

      {/* Tab navigation */}
      <div style={{ display: "flex", gap: 2, marginBottom: "2.5rem", borderBottom: "1px solid var(--border)", paddingBottom: 0 }} className="animate-rise d1">
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            style={{
              padding: "10px 18px 12px",
              borderRadius: 0,
              fontSize: 13, fontWeight: tab === t.id ? 500 : 400,
              fontFamily: "Inter, sans-serif",
              background: "transparent",
              border: "none",
              borderBottom: `2px solid ${tab === t.id ? "var(--accent)" : "transparent"}`,
              color: tab === t.id ? "var(--ink)" : "var(--faint)",
              cursor: "pointer",
              transition: "color 0.15s, border-color 0.15s",
              marginBottom: -1,
            }}
            onMouseEnter={e => { if (tab !== t.id) e.currentTarget.style.color = "var(--muted)"; }}
            onMouseLeave={e => { if (tab !== t.id) e.currentTarget.style.color = "var(--faint)"; }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="animate-fade-in">
        {tab === "brief"    && <InsightsBrief    entries={entries} stats={stats} profile={profile} />}
        {tab === "map"      && <InsightsMap      byDomain={stats.byDomain} />}
        {tab === "timeline" && <InsightsTimeline stats={stats} />}
        {tab === "gallery"  && <InsightsGallery  entries={entries} />}
      </div>
    </div>
  );
}
