"use client";
import { useState } from "react";

const STEPS = [
  {
    n: "01",
    title: "Create a Notion account",
    body: "Go to notion.so and sign up for a free account if you don't already have one.",
    link: { label: "notion.so →", url: "https://notion.so" },
  },
  {
    n: "02",
    title: "Create a new database",
    body: "In Notion, create a new page and add a full-page Table database. Name it CurioStack or anything you prefer.",
  },
  {
    n: "03",
    title: "Add required columns",
    body: "Your database needs these exact columns:",
    table: [
      { name: "Name",         type: "Title (default)" },
      { name: "URL",          type: "URL" },
      { name: "Domain",       type: "Select — AWS, Databricks, Kubernetes, Azure, AI/ML, DevOps, Architecture, Personal, Other" },
      { name: "Service",      type: "Text — auto-filled by AI" },
      { name: "Update Type",  type: "Select — New Feature, Deprecation, Breaking Change, Best Practice, Tutorial, Architecture, Announcement, Research, Other" },
      { name: "One Line",     type: "Text — auto-filled by AI" },
      { name: "Status",       type: "Select — Unread, Reading, Done, To Action, Watching" },
      { name: "Date Saved",   type: "Date" },
      { name: "Your Notes",   type: "Text" },
      { name: "Related Link", type: "URL" },
      { name: "Content Type", type: "Select — Link, Paste Content, Image, Video, Other" },
      { name: "Image Label",  type: "Select — Architecture Diagram, Mind Map, Flow Chart, Infographic, Screenshot, Other" },
      { name: "Has Page",     type: "Checkbox" },
    ],
  },
  {
    n: "04",
    title: "Create a Notion integration",
    body: "Go to notion.so/profile/integrations → New integration. Give it a name (e.g. CurioStack). Copy the Internal Integration Token — this is your NOTION_TOKEN.",
    link: { label: "Create integration →", url: "https://www.notion.so/profile/integrations" },
  },
  {
    n: "05",
    title: "Connect integration to database",
    body: "Open your database in Notion. Click ··· (top right) → Connections → find your integration and connect it.",
  },
  {
    n: "06",
    title: "Get your Database ID",
    body: "Open your database. Copy the URL — it looks like: notion.so/yourname/XXXXXX?v=... The long ID before the ? is your NOTION_DATABASE_ID.",
  },
  {
    n: "07",
    title: "Add keys to .env.local",
    body: "In your project root, open .env.local and fill in:",
    code: "NOTION_TOKEN=secret_...\nNOTION_DATABASE_ID=your_id_here",
  },
  {
    n: "08",
    title: "Restart the dev server",
    body: "Stop and restart npm run dev. Your Notion database is now connected and ready.",
    code: "npm run dev",
  },
];

export function SetupGuide() {
  const [open,        setOpen]        = useState(false);
  const [expanded,    setExpanded]    = useState<string | null>("01");

  return (
    <>
      <style>{`
        @keyframes sg-slide-in  { from { transform: translateX(-100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
        @keyframes sg-slide-out { from { transform: translateX(0); opacity: 1; }     to { transform: translateX(-100%); opacity: 0; } }
        .sg-panel-open  { animation: sg-slide-in  0.3s cubic-bezier(0.16,1,0.3,1) forwards; }
        .sg-panel-close { animation: sg-slide-out 0.22s ease forwards; }
      `}</style>

      {/* ── Trigger tab — always visible on left edge ── */}
      <div
        style={{
          position: "fixed",
          left: 0,
          top: "50%",
          transform: "translateY(-50%)",
          zIndex: 300,
        }}
      >
        <button
          onClick={() => setOpen(p => !p)}
          title={open ? "Close setup guide" : "Notion setup guide"}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            writingMode: "vertical-rl",
            textOrientation: "mixed",
            transform: "rotate(180deg)",
            gap: 8,
            padding: "16px 8px",
            background: open ? "var(--accent-bg)" : "var(--raised)",
            border: `1px solid ${open ? "var(--accent)" : "var(--border-2)"}`,
            borderLeft: `3px solid ${open ? "var(--accent)" : "var(--muted)"}`,
            borderRadius: "0 var(--radius-md) var(--radius-md) 0",
            color: open ? "var(--accent)" : "var(--muted)",
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: 9,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            cursor: "pointer",
            transition: "color 0.15s, background 0.15s, border-color 0.15s",
            boxShadow: "2px 0 16px rgba(0,0,0,0.2)",
          }}
          onMouseEnter={e => {
            e.currentTarget.style.color = "var(--accent)";
            e.currentTarget.style.background = "var(--accent-bg)";
            e.currentTarget.style.borderColor = "var(--accent)";
          }}
          onMouseLeave={e => {
            e.currentTarget.style.color = open ? "var(--accent)" : "var(--muted)";
            e.currentTarget.style.background = open ? "var(--accent-bg)" : "var(--raised)";
          }}
        >
          <span style={{ fontSize: 11 }}>{open ? "✕" : "?"}</span>
          Setup
        </button>
      </div>

      {/* ── Scrim ── */}
      {open && (
        <div
          onClick={() => setOpen(false)}
          style={{
            position: "fixed", inset: 0, zIndex: 298,
            background: "rgba(0,0,0,0.2)",
            backdropFilter: "blur(2px)",
          }}
        />
      )}

      {/* ── Sidebar panel ── */}
      {open && (
        <div
          className="sg-panel-open"
          style={{
            position: "fixed",
            top: 0, left: 0, bottom: 0,
            zIndex: 299,
            width: "min(380px, 90vw)",
            background: "var(--surface)",
            borderRight: "1px solid var(--border-2)",
            display: "flex",
            flexDirection: "column",
            overflowY: "auto",
          }}
        >
          {/* Panel header */}
          <div style={{
            position: "sticky", top: 0,
            background: "var(--surface)",
            borderBottom: "1px solid var(--border)",
            padding: "1.25rem 1.5rem",
            display: "flex", alignItems: "center", justifyContent: "space-between",
            zIndex: 1,
          }}>
            <div>
              <div style={{
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: 9, letterSpacing: "0.12em",
                textTransform: "uppercase",
                color: "var(--accent)",
                marginBottom: 4,
              }}>
                Notion Setup Guide
              </div>
              <div style={{
                fontFamily: "'Instrument Serif', serif",
                fontSize: "1.15rem", color: "var(--ink)",
              }}>
                Connect your knowledge base
              </div>
            </div>
            <button
              onClick={() => setOpen(false)}
              style={{
                width: 28, height: 28, borderRadius: "50%",
                background: "var(--raised)", border: "1px solid var(--border)",
                color: "var(--muted)", fontSize: 16,
                display: "flex", alignItems: "center", justifyContent: "center",
                flexShrink: 0, transition: "color 0.15s",
              }}
              onMouseEnter={e => (e.currentTarget.style.color = "var(--ink)")}
              onMouseLeave={e => (e.currentTarget.style.color = "var(--muted)")}
            >
              ×
            </button>
          </div>

          {/* Steps */}
          <div style={{ padding: "1rem 0", flex: 1 }}>
            {STEPS.map(step => {
              const isOpen = expanded === step.n;
              return (
                <div
                  key={step.n}
                  style={{
                    borderBottom: "1px solid var(--border)",
                  }}
                >
                  {/* Step header — clickable */}
                  <button
                    onClick={() => setExpanded(isOpen ? null : step.n)}
                    style={{
                      width: "100%",
                      display: "flex", alignItems: "center", gap: 12,
                      padding: "1rem 1.5rem",
                      background: isOpen ? "var(--raised)" : "transparent",
                      border: "none",
                      cursor: "pointer",
                      textAlign: "left",
                      transition: "background 0.15s",
                    }}
                    onMouseEnter={e => { if (!isOpen) e.currentTarget.style.background = "var(--raised)"; }}
                    onMouseLeave={e => { if (!isOpen) e.currentTarget.style.background = "transparent"; }}
                  >
                    <span style={{
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: 9, color: isOpen ? "var(--accent)" : "var(--faint)",
                      letterSpacing: "0.08em", minWidth: 18, flexShrink: 0,
                      transition: "color 0.15s",
                    }}>
                      {step.n}
                    </span>
                    <span style={{
                      fontSize: 13, fontWeight: 500,
                      color: isOpen ? "var(--ink)" : "var(--muted)",
                      flex: 1, transition: "color 0.15s",
                    }}>
                      {step.title}
                    </span>
                    <span style={{
                      fontSize: 11, color: "var(--faint)",
                      transform: isOpen ? "rotate(90deg)" : "rotate(0deg)",
                      transition: "transform 0.2s",
                      flexShrink: 0,
                    }}>
                      ›
                    </span>
                  </button>

                  {/* Step body */}
                  {isOpen && (
                    <div style={{ padding: "0 1.5rem 1.25rem 3.25rem" }}>
                      <p style={{
                        fontSize: 13, fontWeight: 300,
                        color: "var(--muted)", lineHeight: 1.65,
                        marginBottom: step.table || step.code || step.link ? "0.875rem" : 0,
                      }}>
                        {step.body}
                      </p>

                      {/* Column table */}
                      {step.table && (
                        <div style={{
                          border: "1px solid var(--border)",
                          borderRadius: "var(--radius-md)",
                          overflow: "hidden",
                          marginBottom: step.link ? "0.875rem" : 0,
                        }}>
                          {step.table.map((row, i) => (
                            <div key={row.name} style={{
                              display: "flex", alignItems: "center",
                              padding: "7px 12px",
                              background: i % 2 === 0 ? "var(--raised)" : "transparent",
                              borderBottom: i < step.table!.length - 1 ? "1px solid var(--border)" : "none",
                              gap: 12,
                            }}>
                              <span style={{
                                fontFamily: "'JetBrains Mono', monospace",
                                fontSize: 11, color: "var(--ink)",
                                minWidth: 100,
                              }}>
                                {row.name}
                              </span>
                              <span style={{
                                fontSize: 11, color: "var(--faint)", fontWeight: 300,
                              }}>
                                {row.type}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Code block */}
                      {step.code && (
                        <pre style={{
                          fontFamily: "'JetBrains Mono', monospace",
                          fontSize: 11, color: "var(--muted)",
                          background: "var(--raised)",
                          border: "1px solid var(--border)",
                          borderRadius: "var(--radius-md)",
                          padding: "10px 12px",
                          whiteSpace: "pre-wrap",
                          wordBreak: "break-all",
                          lineHeight: 1.6,
                          marginBottom: step.link ? "0.875rem" : 0,
                        }}>
                          {step.code}
                        </pre>
                      )}

                      {/* External link */}
                      {step.link && (
                        <a
                          href={step.link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            fontFamily: "'JetBrains Mono', monospace",
                            fontSize: 10, color: "var(--accent)",
                            letterSpacing: "0.04em",
                            transition: "opacity 0.15s",
                          }}
                          onMouseEnter={e => (e.currentTarget.style.opacity = "0.7")}
                          onMouseLeave={e => (e.currentTarget.style.opacity = "1")}
                        >
                          {step.link.label}
                        </a>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Footer */}
          <div style={{
            padding: "1rem 1.5rem",
            borderTop: "1px solid var(--border)",
            fontSize: 11, color: "var(--faint)",
            fontFamily: "'JetBrains Mono', monospace",
            letterSpacing: "0.03em",
            lineHeight: 1.6,
          }}>
            Need help? Check the README or open an issue on GitHub.
          </div>
        </div>
      )}
    </>
  );
}
