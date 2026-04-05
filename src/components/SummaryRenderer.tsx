"use client";

export function SummaryRenderer({ text, className = "" }: { text: string; className?: string }) {
  if (!text) return null;

  type Block = { type: "h" | "p" | "ul"; content: string | string[] };
  const blocks: Block[] = [];
  let bullets: string[] = [];

  const flush = () => {
    if (bullets.length) {
      blocks.push({ type: "ul", content: [...bullets] });
      bullets = [];
    }
  };

  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) { flush(); continue; }

    // Markdown bold heading: **Section Name** (from fresh AI response)
    if (line.startsWith("**") && line.endsWith("**") && line.length > 4) {
      flush();
      blocks.push({ type: "h", content: line.replace(/\*\*/g, "") });

    // Plaintext heading: "What Changed" / "Why It Matters" etc. (loaded from Notion)
    } else if (/^(What Changed|Why It Matters|Key Points|Action Required)$/i.test(line)) {
      flush();
      blocks.push({ type: "h", content: line });

    // Bullet: markdown (- ) or normalised (• )
    } else if (line.startsWith("- ") || line.startsWith("• ")) {
      bullets.push(line.slice(2));

    } else {
      flush();
      blocks.push({ type: "p", content: line });
    }
  }
  flush();

  return (
    <div className={className}>
      {blocks.map((b, i) => {
        if (b.type === "h") return (
          <p
            key={i}
            style={{
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: 10,
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              color: "var(--accent)",
              marginTop: i === 0 ? 0 : "1.25rem",
              marginBottom: "0.5rem",
            }}
          >
            {b.content as string}
          </p>
        );

        if (b.type === "ul") return (
          <ul key={i} style={{ listStyle: "none", padding: 0, margin: "0 0 0.75rem" }}>
            {(b.content as string[]).map((item, j) => (
              <li key={j} style={{
                display: "flex", gap: "0.625rem",
                fontSize: "var(--reading-size, 14px)", fontWeight: 300, lineHeight: 1.7,
                color: "var(--ink)",
                marginBottom: 6,
              }}>
                <span style={{
                  marginTop: 7,
                  width: 4, height: 4,
                  borderRadius: "50%",
                  background: "var(--accent)",
                  flexShrink: 0,
                  display: "inline-block",
                }} />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        );

        return (
          <p key={i} style={{
            fontSize: "var(--reading-size, 14px)", fontWeight: 300,
            lineHeight: 1.75, color: "var(--ink)",
            marginBottom: "0.65rem",
          }}>
            {b.content as string}
          </p>
        );
      })}
    </div>
  );
}
