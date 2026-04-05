"use client";
import type { Domain } from "@/types";

interface Props {
  domain: Domain;
  selected?: boolean;
  onClick?:  () => void;
  size?:     "sm" | "md";
}

// Only the brand color per category — backgrounds derived from CSS vars
// so they work in both light and dark theme
const DOT_COLOR: Record<string, string> = {
  AWS:        "#E8872A",
  Databricks: "#E0527A",
  Kubernetes: "#4A8AC4",
  Azure:      "#6A8ED0",
  "AI/ML":    "#9070F0",
  DevOps:     "#38B89A",
  Other:      "#888892",
};

export function CategoryTag({ domain, selected, onClick, size = "md" }: Props) {
  const dot   = DOT_COLOR[domain] || DOT_COLOR.Other;
  const isBtn = typeof onClick === "function";
  const pad   = size === "sm" ? "4px 10px" : "6px 12px";
  const fs    = size === "sm" ? 11 : 12;

  const baseStyle: React.CSSProperties = {
    background:    selected
      ? `color-mix(in srgb, ${dot} 14%, var(--raised))`
      : "var(--raised)",
    border:        `1px solid ${selected ? dot : "var(--border-2)"}`,
    color:         selected ? dot : "var(--muted)",
    borderRadius:  100,
    padding:       pad,
    fontSize:      fs,
    fontFamily:    "Inter, sans-serif",
    fontWeight:    selected ? 500 : 400,
    letterSpacing: "0.02em",
    cursor:        isBtn ? "pointer" : "default",
    display:       "inline-flex",
    alignItems:    "center",
    gap:           6,
    transition:    "all 0.15s",
    whiteSpace:    "nowrap",
    lineHeight:    1,
  };

  const dotEl = (
    <span style={{
      width: 6, height: 6, borderRadius: "50%",
      background: dot, flexShrink: 0,
      display: "inline-block",
    }} />
  );

  if (isBtn) {
    return (
      <button
        type="button"
        style={baseStyle}
        onClick={onClick}
        onMouseEnter={e => {
          if (!selected) {
            e.currentTarget.style.borderColor = dot;
            e.currentTarget.style.color       = dot;
          }
        }}
        onMouseLeave={e => {
          if (!selected) {
            e.currentTarget.style.borderColor = "var(--border-2)";
            e.currentTarget.style.color       = "var(--muted)";
          }
        }}
      >
        {dotEl}{domain}
      </button>
    );
  }

  return <span style={baseStyle}>{dotEl}{domain}</span>;
}
