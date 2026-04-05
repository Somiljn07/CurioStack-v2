"use client";
import { useEffect, useState } from "react";
import { CategoryTag } from "./CategoryTag";
import type { Entry } from "@/types";

interface ToastProps {
  entry: Entry;
  notionFailed?: boolean;
  onDismiss: () => void;
  onViewSummary: (entry: Entry) => void;
}

export function Toast({ entry, notionFailed, onDismiss, onViewSummary }: ToastProps) {
  const [visible, setVisible] = useState(false);
  const [leaving, setLeaving] = useState(false);

  // Slide in on mount
  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 16);
    return () => clearTimeout(t);
  }, []);

  // Auto-dismiss after 6s (longer if Notion failed — user needs to act)
  useEffect(() => {
    if (notionFailed) return; // don't auto-dismiss if Notion failed
    const t = setTimeout(() => dismiss(), 6000);
    return () => clearTimeout(t);
  }, [notionFailed]); // eslint-disable-line

  function dismiss() {
    setLeaving(true);
    setTimeout(onDismiss, 280);
  }

  const title = entry.title.length > 72
    ? entry.title.slice(0, 72) + "…"
    : entry.title;

  return (
    <>
      <style>{`
        @keyframes toast-in  { from { transform: translateY(16px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        @keyframes toast-out { from { transform: translateY(0);    opacity: 1; } to { transform: translateY(16px); opacity: 0; } }
        .toast-enter { animation: toast-in  0.28s cubic-bezier(0.16,1,0.3,1) both; }
        .toast-leave  { animation: toast-out 0.25s ease both; }
      `}</style>

      <div
        className={leaving ? "toast-leave" : visible ? "toast-enter" : ""}
        style={{
          position: "fixed",
          bottom: 24,
          left: "50%",
          transform: "translateX(-50%)",
          zIndex: 1000,
          width: "min(520px, calc(100vw - 2rem))",
          background: notionFailed ? "var(--danger-bg)" : "var(--surface)",
          border: `1px solid ${notionFailed ? "var(--danger-border)" : "var(--border-2)"}`,
          borderRadius: "var(--radius-xl)",
          padding: "14px 16px",
          display: "flex",
          flexDirection: "column",
          gap: 10,
          boxShadow: "0 8px 32px rgba(0,0,0,0.12)",
          opacity: visible ? 1 : 0,
        }}
        role="status"
        aria-live="polite"
      >
        {/* Top row: status badge + dismiss */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
            {notionFailed ? (
              <>
                <span style={{
                  width: 18, height: 18, borderRadius: "50%",
                  background: "var(--danger-bg)",
                  border: "1px solid var(--danger-border)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 9, color: "var(--danger)", flexShrink: 0,
                }}>!</span>
                <span style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: 10, color: "var(--danger)",
                  letterSpacing: "0.08em", textTransform: "uppercase",
                }}>
                  Summary saved · Notion sync failed
                </span>
              </>
            ) : (
              <>
                <span style={{
                  width: 18, height: 18, borderRadius: "50%",
                  background: "var(--accent-bg)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 9, fontWeight: 700, color: "var(--accent)", flexShrink: 0,
                }}>✓</span>
                <span style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: 10, color: "var(--accent)",
                  letterSpacing: "0.08em", textTransform: "uppercase",
                }}>
                  Saved to Notion
                </span>
              </>
            )}
          </div>

          <button
            onClick={dismiss}
            aria-label="Dismiss notification"
            style={{
              width: 24, height: 24, borderRadius: "50%",
              background: "none", border: "none",
              color: "var(--faint)", fontSize: 16, lineHeight: 1,
              display: "flex", alignItems: "center", justifyContent: "center",
              flexShrink: 0,
              transition: "color 0.15s",
            }}
            onMouseEnter={e => (e.currentTarget.style.color = "var(--muted)")}
            onMouseLeave={e => (e.currentTarget.style.color = "var(--faint)")}
          >
            ×
          </button>
        </div>

        {/* Article title + category */}
        <div style={{ display: "flex", alignItems: "flex-start", gap: 10, minWidth: 0 }}>
          <CategoryTag domain={entry.domain} size="sm" />
          <span style={{
            fontSize: 13, fontWeight: 400, color: "var(--ink)",
            lineHeight: 1.4, minWidth: 0,
          }}>
            {title}
          </span>
        </div>

        {/* Notion failed: inline summary rescue */}
        {notionFailed && (
          <div style={{
            background: "var(--raised)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-md)",
            padding: "10px 12px",
          }}>
            <p style={{
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: 9, color: "var(--faint)",
              letterSpacing: "0.08em", textTransform: "uppercase",
              marginBottom: 6,
            }}>
              Your summary (copy before dismissing)
            </p>
            <p style={{
              fontSize: 12, fontWeight: 300, color: "var(--muted)",
              lineHeight: 1.6,
              maxHeight: 120,
              overflow: "auto",
            }}>
              {entry.summary.slice(0, 500)}{entry.summary.length > 500 ? "…" : ""}
            </p>
            <button
              onClick={() => {
                navigator.clipboard?.writeText(entry.summary).catch(() => {});
              }}
              style={{
                marginTop: 8,
                padding: "4px 10px",
                borderRadius: "var(--radius-sm)",
                fontSize: 11, fontWeight: 500,
                background: "var(--border)",
                border: "1px solid var(--border-2)",
                color: "var(--muted)",
                transition: "color 0.15s",
              }}
              onMouseEnter={e => (e.currentTarget.style.color = "var(--ink)")}
              onMouseLeave={e => (e.currentTarget.style.color = "var(--muted)")}
            >
              Copy summary
            </button>
          </div>
        )}

        {/* Actions */}
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <button
            onClick={() => { onViewSummary(entry); dismiss(); }}
            style={{
              padding: "5px 12px",
              borderRadius: "var(--radius-md)",
              fontSize: 12, fontWeight: 500,
              background: "var(--raised)",
              border: "1px solid var(--border-2)",
              color: "var(--muted)",
              transition: "border-color 0.15s, color 0.15s",
            }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = "var(--border)"; e.currentTarget.style.color = "var(--ink)"; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = "var(--border-2)"; e.currentTarget.style.color = "var(--muted)"; }}
          >
            View summary →
          </button>

          {!notionFailed && (
            <span style={{ fontSize: 11, color: "var(--faint)", fontWeight: 300 }}>
              auto-dismisses in a moment
            </span>
          )}
        </div>
      </div>
    </>
  );
}
