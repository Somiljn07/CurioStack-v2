"use client";
import { useState } from "react";
import { DOMAINS } from "@/types";
import type { Domain } from "@/types";

export default function BookmarkletPage() {
  const [appUrl,   setAppUrl]   = useState("");
  const [category, setCategory] = useState<Domain>("AWS");
  const [copied,   setCopied]   = useState(false);

  // Build the bookmarklet code string
  function buildCode(url: string, cat: Domain): string {
    const clean = url.trim().replace(/\/$/, "");
    return `javascript:(function(){var u=encodeURIComponent(location.href);var t=encodeURIComponent(document.title);window.open('${clean}/bookmarklet-save?url='+u+'&title='+t+'&category=${cat}','_blank','width=480,height=380,resizable=yes');})()`;
  }

  const code    = appUrl.trim() ? buildCode(appUrl.trim(), category) : "";
  const ready   = appUrl.trim().length > 4;

  function handleCopy() {
    if (!code) return;
    navigator.clipboard.writeText(code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }).catch(() => {
      // Fallback for browsers without clipboard API
      const ta = document.createElement("textarea");
      ta.value = code;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  }

  return (
    <div style={{
      minHeight: "100vh", background: "var(--bg)",
      display: "flex", alignItems: "center", justifyContent: "center",
      padding: "2rem",
    }}>
      <div style={{
        width: "100%", maxWidth: 580,
        background: "var(--surface)",
        border: "1px solid var(--border-2)",
        borderRadius: "var(--radius-xl)",
        padding: "2.5rem",
      }}>

        {/* Header */}
        <p style={{
          fontFamily: "'JetBrains Mono', monospace",
          fontSize: 10, letterSpacing: "0.12em",
          textTransform: "uppercase", color: "var(--accent)",
          marginBottom: "0.75rem",
        }}>
          Bookmarklet Setup
        </p>
        <h1 style={{
          fontFamily: "'Instrument Serif', serif",
          fontSize: "1.8rem", fontWeight: 400,
          color: "var(--ink)", letterSpacing: "-0.02em",
          marginBottom: "0.75rem",
        }}>
          One-click save from any tab
        </h1>
        <p style={{ fontSize: 13, fontWeight: 300, color: "var(--muted)", lineHeight: 1.65, marginBottom: "2rem" }}>
          Generate a bookmarklet code, add it to your browser, and save any
          article to CurioStack in one click — no tab switching needed.
        </p>

        {/* Step 1 — App URL */}
        <div style={{ marginBottom: "1.25rem" }}>
          <label style={{
            display: "block",
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: 10, letterSpacing: "0.1em",
            textTransform: "uppercase", color: "var(--muted)",
            marginBottom: 8,
          }}>
            Step 1 — Your CurioStack URL
          </label>
          <input
            type="url"
            value={appUrl}
            onChange={e => { setAppUrl(e.target.value); setCopied(false); }}
            placeholder="https://your-app.vercel.app  or  http://localhost:3000"
            style={{
              width: "100%", height: 40, padding: "0 14px",
              background: "var(--input-bg, var(--raised))",
              border: "1px solid var(--input-border, var(--border-2))",
              borderRadius: "var(--radius-md)",
              color: "var(--ink)", outline: "none",
              fontSize: 13, fontWeight: 300,
              transition: "border-color 0.15s",
            }}
            onFocus={e => (e.target.style.borderColor = "var(--accent)")}
            onBlur={e  => (e.target.style.borderColor = "var(--input-border, var(--border-2))")}
          />
        </div>

        {/* Step 2 — Default category */}
        <div style={{ marginBottom: "2rem" }}>
          <label style={{
            display: "block",
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: 10, letterSpacing: "0.1em",
            textTransform: "uppercase", color: "var(--muted)",
            marginBottom: 8,
          }}>
            Step 2 — Default category
          </label>
          <select
            value={category}
            onChange={e => { setCategory(e.target.value as Category); setCopied(false); }}
            style={{
              height: 40, padding: "0 12px",
              background: "var(--input-bg, var(--raised))",
              border: "1px solid var(--input-border, var(--border-2))",
              borderRadius: "var(--radius-md)", color: "var(--ink)",
              fontSize: 13, fontFamily: "Inter, sans-serif",
            }}
          >
            {DOMAINS.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        {/* Step 3 — Copy code */}
        <div style={{ marginBottom: "2rem" }}>
          <label style={{
            display: "block",
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: 10, letterSpacing: "0.1em",
            textTransform: "uppercase", color: "var(--muted)",
            marginBottom: 8,
          }}>
            Step 3 — Copy bookmarklet code
          </label>

          {/* Code preview box */}
          <div style={{
            background: "var(--raised)",
            border: `1px solid ${ready ? "var(--border-2)" : "var(--border)"}`,
            borderRadius: "var(--radius-md)",
            padding: "10px 14px",
            marginBottom: 10,
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: 11,
            color: ready ? "var(--muted)" : "var(--faint)",
            lineHeight: 1.5,
            wordBreak: "break-all",
            minHeight: 48,
            display: "flex", alignItems: "center",
          }}>
            {ready
              ? code.slice(0, 120) + "..."
              : "Enter your app URL above to generate the code"}
          </div>

          <button
            onClick={handleCopy}
            disabled={!ready}
            style={{
              height: 40, padding: "0 24px",
              borderRadius: "var(--radius-md)",
              background: copied ? "var(--accent-bg)" : ready ? "var(--accent)" : "var(--raised)",
              color: copied ? "var(--accent)" : ready ? "var(--bg)" : "var(--faint)",
              border: `1px solid ${copied ? "var(--accent)" : "transparent"}`,
              fontSize: 13, fontWeight: 500,
              fontFamily: "Inter, sans-serif",
              cursor: ready ? "pointer" : "not-allowed",
              transition: "all 0.15s",
              display: "flex", alignItems: "center", gap: 8,
            }}
          >
            {copied ? "✓ Copied!" : "Copy bookmarklet code"}
          </button>
        </div>

        {/* Step 4 — Instructions */}
        <div style={{
          background: "var(--raised)",
          border: "1px solid var(--border)",
          borderRadius: "var(--radius-lg)",
          padding: "1.25rem 1.5rem",
        }}>
          <p style={{
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: 9, letterSpacing: "0.1em",
            textTransform: "uppercase", color: "var(--faint)",
            marginBottom: 12,
          }}>
            Step 4 — Add to browser bookmarks bar
          </p>

          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {[
              { browser: "Chrome / Edge", steps: "Bookmarks bar → right click → Add page → paste code as URL, name it \"Save to CurioStack\"" },
              { browser: "Firefox", steps: "Bookmarks → Manage bookmarks → New bookmark → paste code as Location" },
              { browser: "Safari", steps: "Bookmarks → Add bookmark → edit URL field and paste the code" },
            ].map(b => (
              <div key={b.browser} style={{ display: "flex", gap: 12 }}>
                <span style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: 10, color: "var(--accent)",
                  minWidth: 100, flexShrink: 0, paddingTop: 1,
                }}>
                  {b.browser}
                </span>
                <span style={{ fontSize: 12, fontWeight: 300, color: "var(--muted)", lineHeight: 1.55 }}>
                  {b.steps}
                </span>
              </div>
            ))}
          </div>

          <div style={{
            marginTop: "1rem", paddingTop: "1rem",
            borderTop: "1px solid var(--border)",
          }}>
            <p style={{
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: 9, letterSpacing: "0.08em",
              textTransform: "uppercase", color: "var(--accent)",
              marginBottom: 6,
            }}>
              Daily use
            </p>
            <p style={{ fontSize: 12, fontWeight: 300, color: "var(--muted)", lineHeight: 1.6 }}>
              Open any article → click "Save to CurioStack" in your bookmarks bar
              → a small window appears with the URL pre-filled → add notes → Save.
              The window closes automatically after saving.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
