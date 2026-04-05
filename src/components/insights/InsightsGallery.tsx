"use client";
import { useState } from "react";
import type { Entry, ImageLabel } from "@/types";

const LABEL_COLORS: Record<string, string> = {
  "Architecture Diagram": "#E8872A",
  "Mind Map":             "#9070F0",
  "Flow Chart":           "#4A8AC4",
  "Infographic":          "#38B89A",
  "Screenshot":           "#888892",
  "Other":                "#888892",
};

export function InsightsGallery({ entries }: { entries: Entry[] }) {
  const [filter, setFilter] = useState<ImageLabel | "All">("All");
  const [selected, setSelected] = useState<Entry | null>(null);

  const images = entries.filter(e => e.contentType === "Image");
  const filtered = filter === "All" ? images : images.filter(e => e.imageLabel === filter);

  const labels = ["All", ...Array.from(new Set(images.map(e => e.imageLabel).filter(Boolean)))] as (ImageLabel | "All")[];

  if (images.length === 0) {
    return (
      <div style={{ textAlign: "center", padding: "4rem 0" }}>
        <div style={{ width: 64, height: 64, borderRadius: "var(--radius-xl)", background: "var(--raised)", border: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1.5rem", fontSize: 24, color: "var(--faint)" }}>◫</div>
        <p style={{ fontFamily: "'Instrument Serif', serif", fontSize: "1.4rem", color: "var(--ink)", marginBottom: 8 }}>No images yet</p>
        <p style={{ fontSize: 13, fontWeight: 300, color: "var(--faint)", lineHeight: 1.6 }}>
          Upload architecture diagrams, mind maps, or any visual<br />by selecting "Image" in the Save form.
        </p>
      </div>
    );
  }

  return (
    <div>
      {/* Filter pills */}
      {labels.length > 1 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: "1.5rem" }}>
          {labels.map(lbl => {
            const col = lbl === "All" ? "var(--ink)" : LABEL_COLORS[lbl] ?? LABEL_COLORS.Other;
            const active = filter === lbl;
            return (
              <button key={lbl} onClick={() => setFilter(lbl)}
                style={{ padding: "5px 12px", borderRadius: 100, fontSize: 12, fontFamily: "Inter, sans-serif", background: active ? (lbl === "All" ? "var(--ink)" : `${col}18`) : "var(--raised)", border: `1px solid ${active ? col : "var(--border-2)"}`, color: active ? (lbl === "All" ? "var(--bg)" : col) : "var(--muted)", cursor: "pointer", transition: "all 0.15s" }}>
                {lbl}
              </button>
            );
          })}
        </div>
      )}

      {/* Image grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 16 }}>
        {filtered.map(entry => {
          const col = LABEL_COLORS[entry.imageLabel ?? "Other"] ?? LABEL_COLORS.Other;
          const s3Url = entry.imageKey ? `https://${process.env.NEXT_PUBLIC_S3_BUCKET}.s3.${process.env.NEXT_PUBLIC_AWS_REGION ?? "ap-south-1"}.amazonaws.com/${entry.imageKey}` : null;

          return (
            <div key={entry.id} onClick={() => setSelected(entry)}
              style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", overflow: "hidden", cursor: "pointer", transition: "all 0.15s" }}
              onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.borderColor = col; (e.currentTarget as HTMLDivElement).style.transform = "translateY(-2px)"; }}
              onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.borderColor = "var(--border)"; (e.currentTarget as HTMLDivElement).style.transform = "translateY(0)"; }}
            >
              {/* Image or placeholder */}
              <div style={{ height: 140, background: `${col}12`, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
                {s3Url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={s3Url} alt={entry.title} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                ) : (
                  <span style={{ fontSize: 32, opacity: 0.4 }}>◫</span>
                )}
              </div>
              {/* Caption */}
              <div style={{ padding: "0.75rem 1rem" }}>
                <div style={{ fontSize: 12, fontWeight: 500, color: "var(--ink)", lineHeight: 1.3, marginBottom: 4, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{entry.title}</div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span style={{ fontSize: 10, color: col, fontFamily: "'JetBrains Mono', monospace" }}>{entry.imageLabel ?? "Image"}</span>
                  <span style={{ fontSize: 10, color: "var(--faint)", fontFamily: "'JetBrains Mono', monospace" }}>{entry.date}</span>
                </div>
                {entry.notes && <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 4, fontWeight: 300, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>"{entry.notes}"</div>}
              </div>
            </div>
          );
        })}
      </div>

      {/* Lightbox */}
      {selected && (
        <>
          <div onClick={() => setSelected(null)} style={{ position: "fixed", inset: 0, zIndex: 500, background: "rgba(0,0,0,0.85)", backdropFilter: "blur(8px)" }} />
          <div style={{ position: "fixed", top: "50%", left: "50%", transform: "translate(-50%,-50%)", zIndex: 501, maxWidth: "min(800px, 90vw)", width: "100%", maxHeight: "90vh", background: "var(--surface)", borderRadius: "var(--radius-xl)", border: "1px solid var(--border-2)", overflow: "hidden", display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "1rem 1.5rem", borderBottom: "1px solid var(--border)" }}>
              <div>
                <div style={{ fontFamily: "'Instrument Serif', serif", fontSize: "1.1rem", color: "var(--ink)" }}>{selected.title}</div>
                <div style={{ fontSize: 11, color: "var(--faint)", marginTop: 2 }}>{selected.imageLabel} · {selected.domain} · {selected.date}</div>
              </div>
              <button onClick={() => setSelected(null)} style={{ width: 28, height: 28, borderRadius: "50%", background: "var(--raised)", border: "1px solid var(--border)", color: "var(--muted)", fontSize: 16, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>×</button>
            </div>
            {selected.imageKey ? (
              <div style={{ flex: 1, overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", padding: "1.5rem", background: "var(--raised)" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`https://${process.env.NEXT_PUBLIC_S3_BUCKET}.s3.ap-south-1.amazonaws.com/${selected.imageKey}`} alt={selected.title} style={{ maxWidth: "100%", maxHeight: "60vh", objectFit: "contain", borderRadius: "var(--radius-md)" }} />
              </div>
            ) : (
              <div style={{ height: 200, display: "flex", alignItems: "center", justifyContent: "center", background: "var(--raised)", fontSize: 48, opacity: 0.3 }}>◫</div>
            )}
            {selected.notes && (
              <div style={{ padding: "1rem 1.5rem", borderTop: "1px solid var(--border)" }}>
                <p style={{ fontSize: 12, fontWeight: 300, color: "var(--muted)", fontStyle: "italic" }}>"{selected.notes}"</p>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
