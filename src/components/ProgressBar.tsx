"use client";
import { useEffect, useState, useRef } from "react";

const STEPS = ["fetch", "read", "summarise", "save"] as const;
type Step = typeof STEPS[number];

export function ProgressBar({ active }: { active: boolean }) {
  const [currentStep, setCurrentStep] = useState<number>(0);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    if (!active) {
      // Clear all timers and reset
      timersRef.current.forEach(clearTimeout);
      timersRef.current = [];
      setCurrentStep(0);
      return;
    }

    setCurrentStep(0);
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];

    // Stagger steps across typical 3–10s window
    // Steps advance but never "complete" — real completion is when active flips false
    const delays = [2000, 5000, 8000];
    timersRef.current = delays.map((d, i) =>
      setTimeout(() => setCurrentStep(i + 1), d)
    );

    return () => {
      timersRef.current.forEach(clearTimeout);
    };
  }, [active]);

  if (!active) return null;

  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 10,
      marginTop: "1.25rem",
      padding: "10px 0",
    }} className="animate-fade-in">

      {/* Spinner */}
      <span style={{
        width: 13, height: 13, borderRadius: "50%",
        border: "1.5px solid var(--border-2)",
        borderTopColor: "var(--accent)",
        display: "inline-block", flexShrink: 0,
        animation: "spin 0.75s linear infinite",
      }} />

      {/* Step indicators */}
      <div style={{ display: "flex", alignItems: "center", gap: 0 }}>
        {STEPS.map((step, i) => {
          const done    = i < currentStep;
          const current = i === currentStep;

          return (
            <span key={step} style={{ display: "flex", alignItems: "center", gap: 0 }}>
              <span
                style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: 11,
                  color: done ? "var(--accent)" : current ? "var(--ink)" : "var(--faint)",
                  transition: "color 0.3s",
                  letterSpacing: "0.02em",
                }}
              >
                {done ? "✓" : step}
              </span>

              {i < STEPS.length - 1 && (
                <span style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: 11,
                  color: "var(--faint)",
                  margin: "0 6px",
                }}>
                  ·
                </span>
              )}
            </span>
          );
        })}
      </div>
    </div>
  );
}
