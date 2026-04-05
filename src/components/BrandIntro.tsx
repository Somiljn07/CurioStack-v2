"use client";
import { useState, useEffect } from "react";

const BRAND_KEY = "cs_brand_shown";

export function BrandIntro({ onDone }: { onDone: () => void }) {
  const [visible, setVisible] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 60);
    return () => clearTimeout(t);
  }, []);

  function handleContinue() {
    setLeaving(true);
    setTimeout(() => {
      try { localStorage.setItem(BRAND_KEY, "1"); } catch { /* ignore */ }
      onDone();
    }, 500);
  }

  return (
    <>
      <style>{`
        @keyframes cs-bg-in   { from { opacity:0 } to { opacity:1 } }
        @keyframes cs-bg-out  { from { opacity:1 } to { opacity:0 } }
        @keyframes cs-card-in {
          from { opacity:0; transform: translateY(24px) scale(0.97); }
          to   { opacity:1; transform: translateY(0)    scale(1);    }
        }
        @keyframes cs-card-out {
          from { opacity:1; transform: scale(1);    }
          to   { opacity:0; transform: scale(1.02); }
        }
      `}</style>

      {/* Full screen backdrop */}
      <div
        style={{
          position: "fixed", inset: 0, zIndex: 1000,
          background: "var(--bg)",
          display: "flex", alignItems: "center", justifyContent: "center",
          animation: leaving ? "cs-bg-out 0.5s ease forwards" : "cs-bg-in 0.3s ease forwards",
        }}
      >
        {/* Philosophy card */}
        <div
          style={{
            width: "100%",
            maxWidth: 560,
            margin: "0 2rem",
            background: "var(--surface)",
            border: "1px solid var(--glass-border, var(--border-2))",
            borderRadius: "var(--radius-xl)",
            padding: "3rem 3.5rem",
            textAlign: "center",
            animation: leaving
              ? "cs-card-out 0.4s ease forwards"
              : visible
              ? "cs-card-in 0.55s cubic-bezier(0.16,1,0.3,1) forwards"
              : "none",
            opacity: visible ? 1 : 0,
            boxShadow: "var(--glass-shadow, 0 24px 64px rgba(0,0,0,0.2))",
          }}
        >
          {/* Name deconstruction */}
          <p style={{
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: 10, letterSpacing: "0.14em",
            textTransform: "uppercase",
            color: "var(--accent)",
            marginBottom: "2rem",
          }}>
            Curio — Curiosity + Curation
          </p>

          {/* Wordmark with symbol */}
          <div style={{
            display: "flex", alignItems: "center", justifyContent: "center",
            gap: "clamp(10px, 2vw, 16px)",
            marginBottom: "1.75rem",
          }}>
            {/* Symbol — scales with wordmark */}
            <svg width="clamp(32px, 5vw, 48px)" height="clamp(32px, 5vw, 48px)" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" style={{ flexShrink: 0 }}>
              <path d="M23,4 A14,14 0 1,0 23,28" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round"/>
              <rect x="14" y="11" width="10" height="2.5" rx="1.25" fill="var(--accent)" opacity="0.4"/>
              <rect x="14" y="15" width="13" height="2.5" rx="1.25" fill="var(--accent)" opacity="0.7"/>
              <rect x="14" y="19" width="9"  height="2.5" rx="1.25" fill="var(--accent)"/>
            </svg>
            <div style={{
              fontFamily: "'Instrument Serif', serif",
              fontSize: "clamp(2.4rem, 5vw, 3.2rem)",
              fontWeight: 400,
              color: "var(--ink)",
              letterSpacing: "-0.03em",
              lineHeight: 1,
            }}>
              Curio<span style={{ color: "var(--accent)" }}>Stack</span>
            </div>
          </div>

          {/* Philosophy line */}
          <p style={{
            fontFamily: "'Instrument Serif', serif",
            fontSize: "clamp(1.1rem, 2.5vw, 1.4rem)",
            fontWeight: 400,
            fontStyle: "italic",
            color: "var(--muted)",
            lineHeight: 1.6,
            letterSpacing: "-0.01em",
            marginBottom: "2.5rem",
            maxWidth: 400,
            margin: "0 auto 2.5rem",
          }}>
            Knowledge that compounds,<br />one article at a time.
          </p>

          {/* Divider */}
          <div style={{
            width: 40, height: 1,
            background: "var(--border-2)",
            margin: "0 auto 2rem",
          }} />

          {/* CTA */}
          <button
            onClick={handleContinue}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "10px 28px",
              borderRadius: "var(--radius-md)",
              background: "var(--accent)",
              color: "var(--bg)",
              fontSize: 14,
              fontWeight: 500,
              fontFamily: "Inter, sans-serif",
              border: "none",
              cursor: "pointer",
              transition: "opacity 0.15s, transform 0.15s",
              letterSpacing: "0.01em",
            }}
            onMouseEnter={e => (e.currentTarget.style.opacity = "0.88")}
            onMouseLeave={e => (e.currentTarget.style.opacity = "1")}
          >
            Enter CurioStack
            <span style={{ fontSize: 16, opacity: 0.8 }}>→</span>
          </button>
        </div>
      </div>
    </>
  );
}

export function shouldShowBrandIntro(): boolean {
  if (typeof window === "undefined") return false;
  try { return !localStorage.getItem(BRAND_KEY); } catch { return false; }
}
