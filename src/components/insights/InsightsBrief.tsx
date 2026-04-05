"use client";
import { useState } from "react";
import type { Entry, KBStats, UserProfile } from "@/types";

const DOMAIN_COLORS: Record<string, string> = {
  AWS: "#E8872A", Databricks: "#E0527A", Kubernetes: "#4A8AC4",
  Azure: "#6A8ED0", "AI/ML": "#9070F0", DevOps: "#38B89A",
  Architecture: "#E0A030", Personal: "#60A870", Other: "#888892",
};

const UPDATE_TYPE_ACCENT: Record<string, { bg: string; color: string }> = {
  "Deprecation":     { bg: "rgba(232,135,42,0.08)", color: "#E8872A" },
  "Breaking Change": { bg: "rgba(224,82,122,0.08)", color: "#E0527A" },
  "New Feature":     { bg: "rgba(56,184,154,0.06)", color: "#38B89A" },
};

// Rotating greetings — 5 languages, fun, readable
const GREETINGS = [
  { text: "Good morning",  lang: "English"  },
  { text: "Namaste",       lang: "Hindi"    },
  { text: "Konnichiwa",    lang: "Japanese" },
  { text: "Annyeong",      lang: "Korean"   },
  { text: "Hola",          lang: "Spanish"  },
];

function getGreeting(name: string): { greeting: string; lang: string } {
  const h = new Date().getHours();
  const dayOfYear = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000);
  const greet = GREETINGS[dayOfYear % GREETINGS.length];

  // Time-based suffix in English regardless of language
  let timeSuffix = "";
  if (h >= 5  && h < 12) timeSuffix = "morning";
  else if (h >= 12 && h < 17) timeSuffix = "afternoon";
  else if (h >= 17 && h < 21) timeSuffix = "evening";
  else timeSuffix = "night 🦉";  // late night owl

  // For non-English greetings, show just the greeting word + name
  // For English, use the time-aware version
  const greeting = greet.lang === "English"
    ? `Good ${timeSuffix}, ${name}.`
    : `${greet.text}, ${name}.`;

  return { greeting, lang: greet.lang };
}

function BriefCard({ entry, onRead }: { entry: Entry; onRead: (e: Entry) => void }) {
  const [hovered, setHovered] = useState(false);
  const col    = DOMAIN_COLORS[entry.domain] ?? DOMAIN_COLORS.Other;
  const accent = UPDATE_TYPE_ACCENT[entry.updateType];
  const isUrgent = entry.updateType === "Breaking Change" || entry.updateType === "Deprecation";

  return (
    <div
      onClick={() => onRead(entry)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: hovered
          ? (accent ? accent.bg : "var(--raised)")
          : "var(--surface)",
        borderTop: `1px solid ${hovered ? col + "80" : isUrgent ? accent!.color + "40" : "var(--border)"}`,
        borderRight: `1px solid ${hovered ? col + "80" : isUrgent ? accent!.color + "40" : "var(--border)"}`,
        borderBottom: `1px solid ${hovered ? col + "80" : isUrgent ? accent!.color + "40" : "var(--border)"}`,
        borderLeft: `3px solid ${col}`,
        borderRadius: "var(--radius-lg)",
        padding: "1.25rem",
        cursor: "pointer",
        transform: hovered ? "translateY(-3px)" : "translateY(0)",
        boxShadow: hovered ? `0 8px 24px rgba(0,0,0,0.15), 0 0 0 1px ${col}20` : "none",
        transition: "all 0.2s cubic-bezier(0.16,1,0.3,1)",
        display: "flex", flexDirection: "column", gap: 10,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 10, fontFamily: "'JetBrains Mono', monospace", letterSpacing: "0.08em", textTransform: "uppercase", color: col }}>
          <span style={{ width: 6, height: 6, borderRadius: "50%", background: col, display: "inline-block", boxShadow: hovered ? `0 0 6px ${col}` : "none", transition: "box-shadow 0.2s" }} />
          {entry.domain}
        </span>
        {entry.service && entry.service !== entry.domain && (
          <span style={{ fontSize: 10, fontFamily: "'JetBrains Mono', monospace", color: "var(--faint)", letterSpacing: "0.04em" }}>· {entry.service}</span>
        )}
        {entry.updateType && entry.updateType !== "Other" && (
          <span style={{ fontSize: 10, fontWeight: 500, fontFamily: "'JetBrains Mono', monospace", letterSpacing: "0.06em", textTransform: "uppercase", color: accent?.color ?? "var(--faint)", marginLeft: "auto" }}>
            {entry.updateType}
          </span>
        )}
      </div>

      <div style={{ fontFamily: "'Instrument Serif', serif", fontSize: "1.05rem", fontWeight: 400, color: "var(--ink)", lineHeight: 1.3, letterSpacing: "-0.01em" }}>
        {entry.title}
      </div>

      {entry.oneLine && (
        <div style={{ fontSize: 12, fontWeight: 300, color: "var(--muted)", lineHeight: 1.55 }}>{entry.oneLine}</div>
      )}

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: "auto" }}>
        <span style={{ fontSize: 10, color: "var(--faint)", fontFamily: "'JetBrains Mono', monospace" }}>
          {entry.date}{entry.readTime ? ` · ${entry.readTime}m read` : ""}
        </span>
        <span style={{
          fontSize: 11, fontWeight: 500,
          color: isUrgent ? accent!.color : col,
          transform: hovered ? "translateX(3px)" : "translateX(0)",
          transition: "transform 0.15s",
        }}>
          {isUrgent ? "Action needed →" : "Read →"}
        </span>
      </div>
    </div>
  );
}

export function InsightsBrief({
  entries, stats, profile,
}: {
  entries: Entry[];
  stats:   KBStats;
  profile: { name: string; primaryDomain: string };
}) {
  const [headline,   setHeadline]   = useState<string | null>(null);
  const [briefItems, setBriefItems] = useState<Entry[] | null>(null);
  const [loading,    setLoading]    = useState(false);
  const [generated,  setGenerated]  = useState(false);

  // Include To Action + Watching in brief pool — not just Unread
  const actionable = entries.filter(e =>
    e.status === "Unread" || e.status === "Reading" ||
    e.status === "To Action" || e.status === "Watching"
  );

  const { greeting, lang } = getGreeting(profile.name);

  async function generateBrief() {
    if (loading || actionable.length === 0) return;
    setLoading(true);
    try {
      const res  = await fetch("/api/brief", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entries, stats, profile }),
      });
      const data = await res.json();
      if (data.success) {
        setHeadline(data.headline);
        setBriefItems(data.items);
        setGenerated(true);
      }
    } catch { /* ignore */ }
    finally { setLoading(false); }
  }

  function handleRead(entry: Entry) {
    if (entry.url) window.open(entry.url, "_blank");
  }

  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: "2rem" }}>
        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
          <div>
            <h2 style={{ fontFamily: "'Instrument Serif', serif", fontSize: "clamp(1.6rem, 3vw, 2.2rem)", fontWeight: 400, color: "var(--ink)", letterSpacing: "-0.02em", marginBottom: 6 }}>
              {!generated ? greeting : (headline ?? greeting)}
            </h2>
            {!generated && (
              <p style={{ fontSize: 14, fontWeight: 300, color: "var(--muted)" }}>
                {actionable.length > 0
                  ? <>You have <strong style={{ color: "var(--ink)", fontWeight: 500 }}>{actionable.length}</strong> article{actionable.length !== 1 ? "s" : ""} waiting to be explored.</>
                  : "Everything's explored. Time to save something new."
                }
              </p>
            )}
            {lang !== "English" && (
              <p style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 9, color: "var(--faint)", letterSpacing: "0.08em", marginTop: 4 }}>
                {lang} greeting · rotates daily
              </p>
            )}
          </div>
          <button
            onClick={generateBrief}
            disabled={loading || actionable.length === 0}
            style={{
              height: 36, padding: "0 16px",
              borderRadius: "var(--radius-md)",
              fontSize: 12, fontFamily: "'JetBrains Mono', monospace",
              letterSpacing: "0.04em",
              background: "var(--raised)",
              border: "1px solid var(--border-2)",
              color: actionable.length === 0 ? "var(--faint)" : "var(--muted)",
              cursor: loading || actionable.length === 0 ? "not-allowed" : "pointer",
              display: "flex", alignItems: "center", gap: 6,
              transition: "all 0.15s", flexShrink: 0,
            }}
            onMouseEnter={e => { if (!loading && actionable.length > 0) { e.currentTarget.style.color = "var(--ink)"; e.currentTarget.style.borderColor = "var(--accent)"; }}}
            onMouseLeave={e => { e.currentTarget.style.color = "var(--muted)"; e.currentTarget.style.borderColor = "var(--border-2)"; }}
          >
            {loading ? (
              <><span style={{ width: 10, height: 10, borderRadius: "50%", border: "1.5px solid transparent", borderTopColor: "var(--accent)", display: "inline-block", animation: "spin 0.7s linear infinite" }} />generating...</>
            ) : (
              <>↻ {generated ? "refresh brief" : "generate brief"}</>
            )}
          </button>
        </div>
      </div>

      {/* Cards */}
      {actionable.length === 0 ? (
        <div style={{ textAlign: "center", padding: "4rem 0" }}>
          <div style={{ fontFamily: "'Instrument Serif', serif", fontSize: "1.4rem", color: "var(--ink)", marginBottom: 8 }}>All caught up ✓</div>
          <p style={{ fontSize: 13, fontWeight: 300, color: "var(--faint)" }}>Everything you've saved has been explored.</p>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 16 }}>
          {(briefItems ?? actionable.slice(0, 5)).map(entry => (
            <BriefCard key={entry.id} entry={entry} onRead={handleRead} />
          ))}
        </div>
      )}

      {actionable.length > 5 && (
        <p style={{ marginTop: "1.25rem", fontSize: 12, color: "var(--faint)", fontFamily: "'JetBrains Mono', monospace" }}>
          + {actionable.length - 5} more in your library
        </p>
      )}
    </div>
  );
}
