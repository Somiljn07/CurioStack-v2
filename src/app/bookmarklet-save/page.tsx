"use client";
import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { DOMAINS } from "@/types";
import type { Category } from "@/types";

function BookmarkletSaveInner() {
  const params   = useSearchParams();
  const [url,      setUrl]      = useState(params.get("url") ?? "");
  const [category, setCategory] = useState<Domain>((params.get("category") as Category) ?? "AWS");
  const [notes,    setNotes]    = useState("");
  const [loading,  setLoading]  = useState(false);
  const [done,     setDone]     = useState(false);
  const [error,    setError]    = useState("");

  async function handleSave() {
    if (!url.trim() || loading) return;
    setLoading(true);
    setError("");
    try {
      const res  = await fetch("/api/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim(), category, notes }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error || "Save failed.");
      setDone(true);
      setTimeout(() => window.close(), 1800);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Unexpected error.");
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div style={{
        minHeight: "100vh", background: "var(--bg)",
        display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center",
        gap: 12, padding: "2rem",
      }}>
        <div style={{
          width: 48, height: 48, borderRadius: "50%",
          background: "var(--accent-bg)",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 20, color: "var(--accent)",
        }}>✓</div>
        <p style={{ fontFamily: "'Instrument Serif', serif", fontSize: "1.2rem", color: "var(--ink)" }}>
          Saved to CurioStack
        </p>
        <p style={{ fontSize: 12, color: "var(--faint)", fontWeight: 300 }}>
          This window will close automatically.
        </p>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)", padding: "1.5rem" }}>
      <p style={{
        fontFamily: "'Instrument Serif', serif",
        fontSize: "1.2rem", color: "var(--ink)",
        marginBottom: "1.25rem",
      }}>
        Save to Curio<span style={{ color: "var(--accent)" }}>Stack</span>
      </p>

      <div style={{ display: "flex", flexDirection: "column", gap: "0.875rem" }}>
        {/* URL */}
        <div>
          <label style={{
            display: "block", fontSize: 10,
            fontFamily: "'JetBrains Mono', monospace",
            letterSpacing: "0.1em", textTransform: "uppercase",
            color: "var(--muted)", marginBottom: 6,
          }}>URL</label>
          <input
            type="url" value={url}
            onChange={e => setUrl(e.target.value)}
            style={{
              width: "100%", height: 36, padding: "0 10px",
              background: "var(--input-bg)", border: "1px solid var(--input-border)",
              borderRadius: "var(--radius-md)", color: "var(--ink)",
              fontSize: 12, fontWeight: 300, outline: "none",
            }}
          />
        </div>

        {/* Category */}
        <div>
          <label style={{
            display: "block", fontSize: 10,
            fontFamily: "'JetBrains Mono', monospace",
            letterSpacing: "0.1em", textTransform: "uppercase",
            color: "var(--muted)", marginBottom: 6,
          }}>Category</label>
          <select
            value={category}
            onChange={e => setCategory(e.target.value as Domain)}
            style={{
              width: "100%", height: 36, padding: "0 10px",
              background: "var(--input-bg)", border: "1px solid var(--input-border)",
              borderRadius: "var(--radius-md)", color: "var(--ink)",
              fontSize: 12, fontFamily: "Inter, sans-serif",
            }}
          >
            {DOMAINS.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        {/* Notes */}
        <div>
          <label style={{
            display: "block", fontSize: 10,
            fontFamily: "'JetBrains Mono', monospace",
            letterSpacing: "0.1em", textTransform: "uppercase",
            color: "var(--muted)", marginBottom: 6,
          }}>Notes — optional</label>
          <textarea
            value={notes}
            onChange={e => setNotes(e.target.value)}
            rows={2}
            placeholder="Why does this matter?"
            style={{
              width: "100%", padding: "8px 10px",
              background: "var(--input-bg)", border: "1px solid var(--input-border)",
              borderRadius: "var(--radius-md)", color: "var(--ink)",
              fontSize: 12, fontWeight: 300, resize: "none",
              outline: "none", lineHeight: 1.5,
            }}
          />
        </div>

        {error && (
          <p style={{ fontSize: 12, color: "var(--danger)", fontWeight: 300 }}>{error}</p>
        )}

        <button
          onClick={handleSave}
          disabled={loading || !url.trim()}
          style={{
            height: 38, borderRadius: "var(--radius-md)",
            background: url.trim() ? "var(--accent)" : "var(--raised)",
            color: url.trim() ? "var(--bg)" : "var(--faint)",
            border: "none", fontSize: 13, fontWeight: 500,
            cursor: url.trim() ? "pointer" : "not-allowed",
            display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
            transition: "all 0.15s",
          }}
        >
          {loading ? (
            <><span style={{ width: 13, height: 13, borderRadius: "50%", border: "2px solid transparent", borderTopColor: "var(--bg)", display: "inline-block", animation: "spin 0.7s linear infinite" }} /> Saving...</>
          ) : "Save & summarise ↗"}
        </button>
      </div>
    </div>
  );
}

export default function BookmarkletSavePage() {
  return (
    <Suspense>
      <BookmarkletSaveInner />
    </Suspense>
  );
}
