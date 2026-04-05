"use client";
import { useState } from "react";
import { SummaryRenderer } from "./SummaryRenderer";
import { formatDate } from "@/lib/utils";
import type { Entry, EntryStatus } from "@/types";

const DOMAIN_COLORS: Record<string, string> = {
  AWS: "#E8872A", Databricks: "#E0527A", Kubernetes: "#4A8AC4",
  Azure: "#6A8ED0", "AI/ML": "#9070F0", DevOps: "#38B89A",
  Architecture: "#E0A030", Personal: "#60A870", Other: "#888892",
};

const STATUS_COLORS: Record<string, { bg: string; color: string; border: string }> = {
  "To Action": { bg: "rgba(232,135,42,0.1)",  color: "#E8872A", border: "rgba(232,135,42,0.3)" },
  "Watching":  { bg: "rgba(74,138,196,0.1)",  color: "#4A8AC4", border: "rgba(74,138,196,0.3)" },
  "Done":      { bg: "rgba(56,184,154,0.1)",  color: "#38B89A", border: "rgba(56,184,154,0.3)" },
  "Reading":   { bg: "rgba(144,112,240,0.1)", color: "#9070F0", border: "rgba(144,112,240,0.3)" },
};

const SEVERITY_COLORS: Record<string, string> = {
  "Breaking": "#E0527A", "Deprecation": "#E8872A",
  "Feature": "#38B89A", "Info": "var(--faint)",
};

export function EntryRow({
  entry, index, cleanTitle, onStatusChange, onNotesUpdate, related = [],
}: {
  entry:            Entry;
  index:            number;
  cleanTitle?:      (t: string) => string;
  onStatusChange?:  (id: string, status: EntryStatus) => void;
  onNotesUpdate?:   (id: string, notes: string, relatedLink: string) => void;
  related?:         Entry[];
}) {
  const [exp,            setExp]            = useState(false);
  const [status,         setStatus]         = useState<EntryStatus>(entry.status ?? "Unread");
  const [notionPageUrl,  setNotionPageUrl]  = useState<string | undefined>(entry.notionPageUrl);
  const [creatingPage,   setCreatingPage]   = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [copied,         setCopied]         = useState(false);

  // Edit mode
  const [editing,      setEditing]      = useState(false);
  const [editNotes,    setEditNotes]    = useState(entry.notes ?? "");
  const [editRelated,  setEditRelated]  = useState(entry.relatedLink ?? "");
  const [saving,       setSaving]       = useState(false);

  const { month, day } = formatDate(entry.date);
  const displayTitle   = cleanTitle ? cleanTitle(entry.title) : entry.title;
  const col            = DOMAIN_COLORS[entry.domain] ?? DOMAIN_COLORS.Other;
  const statusStyle    = status !== "None" && status !== "Unread" ? STATUS_COLORS[status] : null;

  async function handleStatusChange(newStatus: EntryStatus) {
    if (!entry.notionId) return;
    setStatus(newStatus);
    setUpdatingStatus(true);
    try {
      await fetch("/api/notion/update-status", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notionId: entry.notionId, status: newStatus }),
      });
      onStatusChange?.(entry.id, newStatus);
    } catch { /* ignore */ }
    finally { setUpdatingStatus(false); }
  }

  async function handleCreatePage() {
    setCreatingPage(true);
    try {
      const res  = await fetch("/api/notion/create-page", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(entry),
      });
      const data = await res.json();
      if (data.success && data.pageUrl) setNotionPageUrl(data.pageUrl);
    } catch { /* ignore */ }
    finally { setCreatingPage(false); }
  }

  function handleCopySummary() {
    const text = entry.oneLine || entry.notes || entry.url || entry.title;
    if (!text) return;
    // Try modern clipboard API first
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        setCopied(true); setTimeout(() => setCopied(false), 2000);
      }).catch(() => fallbackCopy(text));
    } else { fallbackCopy(text); }
  }

  function fallbackCopy(text: string) {
    const ta = document.createElement("textarea");
    ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.focus(); ta.select();
    try { document.execCommand("copy"); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* ignore */ }
    document.body.removeChild(ta);
  }

  async function handleSaveEdit() {
    if (!entry.notionId) { setEditing(false); return; }
    setSaving(true);
    try {
      await fetch("/api/notion/update-notes", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notionId: entry.notionId, notes: editNotes, relatedLink: editRelated }),
      });
      onNotesUpdate?.(entry.id, editNotes, editRelated);
      setEditing(false);
    } catch { /* ignore */ }
    finally { setSaving(false); }
  }

  return (
    <article
      style={{ borderBottom: "1px solid var(--border)", animationDelay: `${Math.min(index * 35, 300)}ms`, transition: "background 0.15s", borderRadius: "var(--radius-md)", margin: "0 -0.5rem", padding: "0 0.5rem" }}
      className="animate-rise"
      onMouseEnter={e => (e.currentTarget.style.background = "var(--raised)")}
      onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
    >
      <div style={{ padding: "1.25rem 0", display: "grid", gridTemplateColumns: "48px 1fr auto", gap: "0 1rem", alignItems: "start" }}>

        {/* ── Date ── */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", paddingTop: 3 }}>
          <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 9, color: "var(--muted)", letterSpacing: "0.1em", textTransform: "uppercase" }}>{month}</span>
          <span style={{ fontFamily: "'Instrument Serif', serif", fontSize: "1.4rem", fontWeight: 400, color: "var(--ink)", lineHeight: 1.1, marginTop: 1 }}>{day}</span>
        </div>

        {/* ── Content ── */}
        <div style={{ minWidth: 0 }}>
          {/* Meta row */}
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6, flexWrap: "wrap" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 10, fontFamily: "'JetBrains Mono', monospace", letterSpacing: "0.08em", textTransform: "uppercase", color: col }}>
              <span style={{ width: 6, height: 6, borderRadius: "50%", background: col, display: "inline-block" }} />
              {entry.domain}
            </span>
            {entry.service && entry.service !== entry.domain && (
              <span style={{ fontSize: 10, fontFamily: "'JetBrains Mono', monospace", color: "var(--faint)" }}>· {entry.service}</span>
            )}
            {entry.severity && entry.severity !== "Info" && (
              <span style={{ fontSize: 10, fontWeight: 500, fontFamily: "'JetBrains Mono', monospace", color: SEVERITY_COLORS[entry.severity] ?? "var(--faint)", letterSpacing: "0.06em", textTransform: "uppercase" }}>{entry.severity}</span>
            )}
            {entry.readTime && (
              <span style={{ fontSize: 10, color: "var(--faint)", fontFamily: "'JetBrains Mono', monospace" }}>{entry.readTime}m</span>
            )}
            {statusStyle && (
              <span style={{ fontSize: 10, fontWeight: 500, padding: "2px 8px", borderRadius: 100, background: statusStyle.bg, color: statusStyle.color, border: `1px solid ${statusStyle.border}`, fontFamily: "'JetBrains Mono', monospace", letterSpacing: "0.04em" }}>{status}</span>
            )}
          </div>

          {/* Title — uses font size class */}
          <h3 onClick={() => setExp(p => !p)} role="button" tabIndex={0}
            onKeyDown={e => e.key === "Enter" && setExp(p => !p)}
            className="entry-title"
            style={{ fontFamily: "'Instrument Serif', serif", fontWeight: 400, color: "var(--ink)", lineHeight: 1.3, letterSpacing: "-0.015em", marginBottom: 6, cursor: "pointer", transition: "color 0.15s" }}
            onMouseEnter={e => (e.currentTarget.style.color = col)}
            onMouseLeave={e => (e.currentTarget.style.color = "var(--ink)")}>
            {displayTitle}
          </h3>

          {/* One-line preview */}
          {!exp && entry.oneLine && (
            <p className="entry-oneline" style={{ fontWeight: 300, color: "var(--muted)", lineHeight: 1.6, marginBottom: 6, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
              {entry.oneLine}
            </p>
          )}

          {/* URL */}
          <a href={entry.url || "#"} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()}
            style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: "var(--faint)", display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "85%", transition: "color 0.15s" }}
            onMouseEnter={e => (e.currentTarget.style.color = "var(--muted)")}
            onMouseLeave={e => (e.currentTarget.style.color = "var(--faint)")}>
            {(entry.url || "").replace(/^https?:\/\//, "").slice(0, 90)}{(entry.url || "").length > 90 ? "…" : ""}
          </a>

          {/* Notes */}
          {entry.notes && !editing && (
            <p style={{ marginTop: 6, fontSize: 12, fontWeight: 300, fontStyle: "italic", color: "var(--faint)", lineHeight: 1.55 }}>
              &ldquo;{entry.notes}&rdquo;
            </p>
          )}

          {/* ── Edit mode ── */}
          {editing && (
            <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 8 }} className="animate-slide-down">
              <textarea value={editNotes} onChange={e => setEditNotes(e.target.value)} rows={3}
                placeholder="Add your notes…"
                style={{ width: "100%", padding: "8px 10px", background: "var(--raised)", border: "1px solid var(--border-2)", borderRadius: "var(--radius-md)", color: "var(--ink)", fontSize: 13, resize: "vertical", outline: "none", lineHeight: 1.55 }}
                onFocus={e => (e.target.style.borderColor = "var(--accent)")}
                onBlur={e  => (e.target.style.borderColor = "var(--border-2)")}
              />
              <input type="url" value={editRelated} onChange={e => setEditRelated(e.target.value)}
                placeholder="Related doc link (optional)"
                style={{ height: 34, padding: "0 10px", background: "var(--raised)", border: "1px solid var(--border-2)", borderRadius: "var(--radius-md)", color: "var(--ink)", fontSize: 12, outline: "none" }}
                onFocus={e => (e.target.style.borderColor = "var(--accent)")}
                onBlur={e  => (e.target.style.borderColor = "var(--border-2)")}
              />
              <div style={{ display: "flex", gap: 6 }}>
                <button onClick={handleSaveEdit} disabled={saving}
                  style={{ height: 28, padding: "0 14px", borderRadius: "var(--radius-md)", fontSize: 11, fontWeight: 500, background: "var(--accent)", color: "var(--bg)", border: "none", cursor: "pointer" }}>
                  {saving ? "Saving…" : "Save"}
                </button>
                <button onClick={() => { setEditing(false); setEditNotes(entry.notes ?? ""); setEditRelated(entry.relatedLink ?? ""); }}
                  style={{ height: 28, padding: "0 12px", borderRadius: "var(--radius-md)", fontSize: 11, background: "var(--raised)", border: "1px solid var(--border)", color: "var(--muted)", cursor: "pointer" }}>
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* ── Expanded section ── */}
          {exp && !editing && (
            <div style={{ marginTop: "1rem", paddingTop: "1rem", borderTop: "1px solid var(--border)" }} className="animate-slide-down">
              {entry.oneLine && (
                <p className="summary-body" style={{ fontWeight: 300, color: "var(--muted)", lineHeight: 1.65, marginBottom: "1rem", fontStyle: "italic" }}>
                  {entry.oneLine}
                </p>
              )}

              {/* Action bar */}
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                {/* Copy */}
                <button onClick={handleCopySummary}
                  style={{ padding: "5px 12px", height: 30, borderRadius: "var(--radius-md)", fontSize: 11, fontWeight: 500, fontFamily: "Inter, sans-serif", background: copied ? "var(--accent-bg)" : "var(--raised)", border: `1px solid ${copied ? "var(--accent)" : "var(--border)"}`, color: copied ? "var(--accent)" : "var(--muted)", transition: "all 0.15s", cursor: "pointer" }}>
                  {copied ? "Copied ✓" : "Copy"}
                </button>

                {/* Edit */}
                <button onClick={() => setEditing(true)}
                  style={{ padding: "5px 12px", height: 30, borderRadius: "var(--radius-md)", fontSize: 11, fontWeight: 500, fontFamily: "Inter, sans-serif", background: "var(--raised)", border: "1px solid var(--border)", color: "var(--muted)", transition: "all 0.15s", cursor: "pointer" }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = "var(--border-2)"; e.currentTarget.style.color = "var(--ink)"; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = "var(--border)"; e.currentTarget.style.color = "var(--muted)"; }}>
                  ✎ Edit notes
                </button>

                {/* Status */}
                {entry.notionId && (
                  <select value={status} onChange={e => handleStatusChange(e.target.value as EntryStatus)} disabled={updatingStatus}
                    style={{ height: 30, padding: "0 8px", borderRadius: "var(--radius-md)", fontSize: 11, fontFamily: "Inter, sans-serif", background: "var(--raised)", border: "1px solid var(--border)", color: "var(--muted)", cursor: "pointer" }}>
                    <option value="Unread">Set status…</option>
                    <option value="Reading">Reading</option>
                    <option value="To Action">To Action</option>
                    <option value="Watching">Watching</option>
                    <option value="Done">Done</option>
                  </select>
                )}

                {/* Notion page */}
                {entry.notionId && (
                  notionPageUrl ? (
                    <a href={notionPageUrl} target="_blank" rel="noopener noreferrer"
                      style={{ padding: "5px 12px", height: 30, borderRadius: "var(--radius-md)", fontSize: 11, fontWeight: 500, fontFamily: "Inter, sans-serif", background: "var(--raised)", border: "1px solid var(--border)", color: "var(--accent)", transition: "all 0.15s", display: "inline-flex", alignItems: "center", gap: 4, textDecoration: "none" }}
                      onMouseEnter={e => { e.currentTarget.style.borderColor = "var(--accent)"; }}
                      onMouseLeave={e => { e.currentTarget.style.borderColor = "var(--border)"; }}>
                      Open in Notion ↗
                    </a>
                  ) : (
                    <button onClick={handleCreatePage} disabled={creatingPage}
                      style={{ padding: "5px 12px", height: 30, borderRadius: "var(--radius-md)", fontSize: 11, fontWeight: 500, fontFamily: "Inter, sans-serif", background: "var(--raised)", border: "1px solid var(--border)", color: "var(--muted)", transition: "all 0.15s", cursor: creatingPage ? "wait" : "pointer", display: "flex", alignItems: "center", gap: 4 }}
                      onMouseEnter={e => { if (!creatingPage) { e.currentTarget.style.borderColor = "var(--border-2)"; e.currentTarget.style.color = "var(--ink)"; }}}
                      onMouseLeave={e => { e.currentTarget.style.borderColor = "var(--border)"; e.currentTarget.style.color = "var(--muted)"; }}>
                      {creatingPage ? <><span style={{ width: 10, height: 10, borderRadius: "50%", border: "1.5px solid transparent", borderTopColor: "var(--muted)", display: "inline-block", animation: "spin 0.7s linear infinite" }} />Creating…</> : "Create Notion page"}
                    </button>
                  )
                )}

                <button onClick={() => setExp(false)}
                  style={{ fontSize: 11, color: "var(--faint)", background: "none", border: "none", cursor: "pointer", marginLeft: "auto" }}
                  onMouseEnter={e => (e.currentTarget.style.color = "var(--muted)")}
                  onMouseLeave={e => (e.currentTarget.style.color = "var(--faint)")}>
                  collapse ↑
                </button>
              </div>

              {/* Related entries */}
              {related.length > 0 && (
                <div style={{ marginTop: "1.25rem", paddingTop: "1rem", borderTop: "1px solid var(--border)" }}>
                  <p style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 9, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--faint)", marginBottom: 10 }}>Also in {entry.domain}</p>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {related.map(r => (
                      <a key={r.id} href={r.url || "#"} target="_blank" rel="noopener noreferrer"
                        className="entry-oneline"
                        style={{ fontWeight: 300, color: "var(--muted)", lineHeight: 1.4, transition: "color 0.15s", display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
                        onMouseEnter={e => (e.currentTarget.style.color = col)}
                        onMouseLeave={e => (e.currentTarget.style.color = "var(--muted)")}>
                        → {cleanTitle ? cleanTitle(r.title) : r.title}
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* ── Read button ── */}
        <div style={{ paddingTop: 2, flexShrink: 0 }}>
          <button onClick={() => setExp(p => !p)} aria-expanded={exp}
            style={{ padding: "6px 14px", height: 32, borderRadius: "var(--radius-md)", fontSize: 12, fontWeight: 500, fontFamily: "Inter, sans-serif", background: "var(--raised)", border: `1px solid ${exp ? "var(--border-2)" : "var(--border)"}`, color: exp ? "var(--ink)" : "var(--muted)", transition: "all 0.15s", whiteSpace: "nowrap", display: "flex", alignItems: "center" }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = "var(--border-2)"; e.currentTarget.style.color = "var(--ink)"; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = exp ? "var(--border-2)" : "var(--border)"; e.currentTarget.style.color = exp ? "var(--ink)" : "var(--muted)"; }}>
            {exp ? "close" : "read →"}
          </button>
        </div>
      </div>
    </article>
  );
}
