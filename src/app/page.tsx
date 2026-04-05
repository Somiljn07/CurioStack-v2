"use client";
import { useState, useEffect } from "react";
import { SaveView }    from "@/components/SaveView";
import { LibraryView } from "@/components/LibraryView";
import { BrandIntro, shouldShowBrandIntro } from "@/components/BrandIntro";
import { InsightsView } from "@/components/InsightsView";
import { DEFAULT_PROFILE } from "@/types";
import type { Entry }  from "@/types";

type View  = "save" | "library" | "insights";
type Theme = "dark" | "light" | "system";

const FONT_SIZES  = [
  { label: "S", value: 13 },
  { label: "M", value: 15 },
  { label: "L", value: 17 },
  { label: "XL", value: 19 },
];
const DEFAULT_FONT  = 15;
const FONT_KEY      = "kt_font_size";
const THEME_KEY     = "cs_theme";
const VIEW_KEY      = "cs_view";
const DEFAULT_THEME: Theme = "dark";

const THEME_ICONS: Record<Theme, string> = {
  dark:   "◐",
  light:  "○",
  system: "◑",
};

const TITLE_NOISE  = /\s*([-|·•]\s*)?(facebook|linkedin|instagram|twitter|twitch|youtube|podcast|rss|tiktok|email)(\s*[-|·•])?/gi;
const TITLE_SUFFIX = /\s*[-|]\s*(aws|amazon|databricks|microsoft azure|azure|kubernetes|k8s|medium|devops)[^-|]*$/i;
export function cleanDisplayTitle(title: string): string {
  return title.replace(TITLE_NOISE, "").replace(TITLE_SUFFIX, "").replace(/\s{2,}/g, " ").trim() || title;
}

export default function Home() {
  const [mounted, setMounted] = useState(false);
  const [view, setView] = useState<View>("save");
  const [newEntry,   setNewEntry]   = useState<Entry | null>(null);
  const [fontSize,   setFontSize]   = useState(DEFAULT_FONT);
  const [theme,      setTheme]      = useState<Theme>(DEFAULT_THEME);
  const [showBrand,  setShowBrand]  = useState(false);
  const [allEntries,    setAllEntries]    = useState<import("@/types").Entry[]>([]);
  const [entriesLoaded, setEntriesLoaded] = useState(false);
  const [userName, setUserName] = useState<string>("Friend");
  const [themeOpen,   setThemeOpen]   = useState(false);
  const [fontOpen,    setFontOpen]    = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [nameInput,   setNameInput]   = useState("");

  // On mount: load persisted font + theme, check brand intro
  useEffect(() => {
    // Font size
    try {
      const saved = localStorage.getItem(FONT_KEY);
      const size  = saved ? parseInt(saved, 10) : DEFAULT_FONT;
      if (FONT_SIZES.some(f => f.value === size)) {
        setFontSize(size);
        document.documentElement.style.setProperty("--reading-size", `${size}px`);
      }
    } catch { /* ignore */ }

    // Theme — apply the stored preference
    try {
      const saved = (localStorage.getItem(THEME_KEY) as Theme) || DEFAULT_THEME;
      setTheme(saved);
      applyTheme(saved);
    } catch {
      applyTheme(DEFAULT_THEME);
    }

    // Listen for OS preference changes (affects "system" mode)
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onOsChange = () => {
      const current = (localStorage.getItem(THEME_KEY) as Theme) || DEFAULT_THEME;
      if (current === "system") applyTheme("system");
    };
    mq.addEventListener("change", onOsChange);

    // Mark as mounted — suppresses hydration flash
    setMounted(true);
    // Restore last view
    try {
      const v = localStorage.getItem("cs_view") as View | null;
      if (v && ["save","library","insights"].includes(v)) setView(v);
    } catch { /* ignore */ }
    // Restore user name
    try { const n = localStorage.getItem("cs_user_name"); if (n) setUserName(n); } catch { /* ignore */ }
    // Brand intro
    if (shouldShowBrandIntro()) setShowBrand(true);



    return () => mq.removeEventListener("change", onOsChange);
  }, []);

  /** Resolves "system" to the actual OS preference and sets data-theme on <html> */
  function applyTheme(t: Theme) {
    if (t === "system") {
      const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      document.documentElement.setAttribute("data-theme", prefersDark ? "dark" : "light");
    } else {
      document.documentElement.setAttribute("data-theme", t);
    }
  }

  function handleFontSize(size: number) {
    setFontSize(size);
    document.documentElement.style.setProperty("--reading-size", `${size}px`);
    try { localStorage.setItem(FONT_KEY, String(size)); } catch { /* ignore */ }
  }

  function handleTheme(t: Theme) {
    setTheme(t);
    setThemeOpen(false);
    applyTheme(t);
    try { localStorage.setItem(THEME_KEY, t); } catch { /* ignore */ }
  }

  function handleSwitch(v: View) {
    setView(v);
    if (v === "library") setNewEntry(null);
    try { localStorage.setItem(VIEW_KEY, v); } catch { /* ignore */ }
  }

  function handleEntriesLoaded(entries: import("@/types").Entry[]) {
    setAllEntries(entries);
    setEntriesLoaded(true);
  }

  // Load entries for Insights independently so it works without visiting Library first
  useEffect(() => {
    fetch("/api/entries")
      .then(r => r.json())
      .then(data => { if (data.success && data.entries) setAllEntries(data.entries); setEntriesLoaded(true); })
      .catch(() => {});
  }, []);

  return (
    <>
      {showBrand && <BrandIntro onDone={() => setShowBrand(false)} />}

      <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", background: "var(--bg)" }}>

        {/* ── NAV ── */}
        <nav style={{
          position: "sticky", top: 0, zIndex: 50,
          height: "var(--nav-h)",
          borderBottom: "1px solid var(--border)",
          background: "var(--nav-bg)",
          backdropFilter: "blur(20px)",
          WebkitBackdropFilter: "blur(20px)",
        }}>
          <div style={{
            maxWidth: "var(--max-w)", margin: "0 auto",
            padding: "0 var(--page-px)", height: "100%",
            display: "flex", alignItems: "center", justifyContent: "space-between",
            gap: 12,
          }}>

            {/* Wordmark */}
            <button
              onClick={() => handleSwitch("save")}
              style={{
                fontFamily: "'Instrument Serif', serif",
                fontSize: "1.4rem", fontWeight: 400,
                color: "var(--ink)", letterSpacing: "-0.01em",
                lineHeight: 1, display: "flex", alignItems: "center",
                gap: 8, flexShrink: 0,
              }}
              aria-label="CurioStack home"
            >
              {/* CurioStack symbol — C + stacked bars */}
              <svg width="22" height="22" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" style={{ flexShrink: 0 }}>
                <path d="M23,4 A14,14 0 1,0 23,28" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round"/>
                <rect x="14" y="11" width="10" height="2.5" rx="1.25" fill="var(--accent)" opacity="0.4"/>
                <rect x="14" y="15" width="13" height="2.5" rx="1.25" fill="var(--accent)" opacity="0.7"/>
                <rect x="14" y="19" width="9"  height="2.5" rx="1.25" fill="var(--accent)"/>
              </svg><span>Curio<span style={{ color: "var(--accent)" }}>Stack</span></span>
            </button>

            {/* Right cluster */}
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>

              {/* Font size dropdown */}
              <div style={{ position: "relative" }} className="hide-mobile">
                <button
                  onClick={() => { setFontOpen(p => !p); setProfileOpen(false); setThemeOpen(false); }}
                  title="Reading font size"
                  style={{ height: 32, padding: "0 10px", background: "var(--raised)", border: "1px solid var(--border)", borderRadius: "var(--radius-md)", color: "var(--muted)", fontSize: 13, display: "flex", alignItems: "center", gap: 5, transition: "border-color 0.12s, color 0.12s" }}
                  onMouseEnter={e => { e.currentTarget.style.color = "var(--ink)"; e.currentTarget.style.borderColor = "var(--border-2)"; }}
                  onMouseLeave={e => { e.currentTarget.style.color = "var(--muted)"; e.currentTarget.style.borderColor = "var(--border)"; }}
                >
                  <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, letterSpacing: "0.04em" }}>Aa</span>
                  <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, letterSpacing: "0.04em", color: "var(--accent)" }}>
                    {FONT_SIZES.find(f => f.value === fontSize)?.label ?? "M"}
                  </span>
                </button>
                {fontOpen && (
                  <>
                    <div style={{ position: "fixed", inset: 0, zIndex: 98 }} onClick={() => setFontOpen(false)} />
                    <div style={{ position: "absolute", top: "calc(100% + 6px)", right: 0, zIndex: 99, background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", padding: "4px", minWidth: 110, boxShadow: "0 8px 24px rgba(0,0,0,0.18)" }}>
                      {FONT_SIZES.map(({ label, value }) => (
                        <button key={value} onClick={() => { handleFontSize(value); setFontOpen(false); }}
                          style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "7px 10px", borderRadius: "var(--radius-md)", fontSize: 13, fontFamily: "Inter, sans-serif", background: fontSize === value ? "var(--raised)" : "transparent", color: fontSize === value ? "var(--ink)" : "var(--muted)", transition: "background 0.12s, color 0.12s", textAlign: "left" }}
                          onMouseEnter={e => { if (fontSize !== value) { e.currentTarget.style.background = "var(--raised)"; e.currentTarget.style.color = "var(--ink)"; }}}
                          onMouseLeave={e => { if (fontSize !== value) { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "var(--muted)"; }}}
                        >
                          <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10 }}>{label}</span>
                          <span style={{ fontSize: value, fontFamily: "'Instrument Serif', serif", color: "var(--faint)" }}>Ag</span>
                          {fontSize === value && <span style={{ fontSize: 10, color: "var(--accent)" }}>✓</span>}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>

              {/* Profile button */}
              <div style={{ position: "relative" }} className="hide-mobile">
                <button
                  onClick={() => { setProfileOpen(p => !p); setNameInput(userName); setFontOpen(false); setThemeOpen(false); }}
                  title="Your profile"
                  style={{ height: 32, padding: "0 10px", background: "var(--raised)", border: "1px solid var(--border)", borderRadius: "var(--radius-md)", color: "var(--muted)", fontSize: 13, display: "flex", alignItems: "center", gap: 6, transition: "border-color 0.12s, color 0.12s" }}
                  onMouseEnter={e => { e.currentTarget.style.color = "var(--ink)"; e.currentTarget.style.borderColor = "var(--border-2)"; }}
                  onMouseLeave={e => { e.currentTarget.style.color = "var(--muted)"; e.currentTarget.style.borderColor = "var(--border)"; }}
                >
                  <span style={{ width: 18, height: 18, borderRadius: "50%", background: "var(--accent)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9, color: "var(--bg)", fontWeight: 700, flexShrink: 0 }}>
                    {userName.charAt(0).toUpperCase()}
                  </span>
                  <span style={{ fontFamily: "Inter, sans-serif", fontSize: 12 }}>{userName}</span>
                </button>
                {profileOpen && (
                  <>
                    <div style={{ position: "fixed", inset: 0, zIndex: 98 }} onClick={() => setProfileOpen(false)} />
                    <div style={{ position: "absolute", top: "calc(100% + 6px)", right: 0, zIndex: 99, background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", padding: "1rem", minWidth: 200, boxShadow: "0 8px 24px rgba(0,0,0,0.18)" }}>
                      <p style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 9, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--faint)", marginBottom: 8 }}>Your name</p>
                      <input
                        type="text" value={nameInput} onChange={e => setNameInput(e.target.value)}
                        onKeyDown={e => { if (e.key === "Enter") { setUserName(nameInput.trim() || "Friend"); try { localStorage.setItem("cs_user_name", nameInput.trim() || "Friend"); } catch { /**/ } setProfileOpen(false); }}}
                        placeholder="Enter your name"
                        style={{ width: "100%", height: 34, padding: "0 10px", background: "var(--raised)", border: "1px solid var(--border-2)", borderRadius: "var(--radius-md)", color: "var(--ink)", fontSize: 13, outline: "none", marginBottom: 8 }}
                        autoFocus
                      />
                      <button
                        onClick={() => { setUserName(nameInput.trim() || "Friend"); try { localStorage.setItem("cs_user_name", nameInput.trim() || "Friend"); } catch { /**/ } setProfileOpen(false); }}
                        style={{ width: "100%", height: 32, borderRadius: "var(--radius-md)", background: "var(--accent)", color: "var(--bg)", fontSize: 12, fontWeight: 500, border: "none", cursor: "pointer" }}
                      >
                        Save
                      </button>
                    </div>
                  </>
                )}
              </div>

              {/* Theme switcher */}
              <div style={{ position: "relative" }} className="hide-mobile">
                <button
                  onClick={() => setThemeOpen(p => !p)}
                  title="Switch theme"
                  style={{
                    height: 32, padding: "0 10px",
                    background: "var(--raised)",
                    border: "1px solid var(--border)",
                    borderRadius: "var(--radius-md)",
                    color: "var(--muted)",
                    fontSize: 13,
                    display: "flex", alignItems: "center", gap: 5,
                    transition: "border-color 0.12s, color 0.12s",
                  }}
                  onMouseEnter={e => { e.currentTarget.style.color = "var(--ink)"; e.currentTarget.style.borderColor = "var(--border-2)"; }}
                  onMouseLeave={e => { e.currentTarget.style.color = "var(--muted)"; e.currentTarget.style.borderColor = "var(--border)"; }}
                >
                  <span style={{ fontSize: 12 }}>{THEME_ICONS[theme]}</span>
                  <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, letterSpacing: "0.04em" }}>
                    {theme}
                  </span>
                </button>

                {/* Dropdown */}
                {themeOpen && (
                  <>
                    {/* Click-away */}
                    <div
                      style={{ position: "fixed", inset: 0, zIndex: 98 }}
                      onClick={() => setThemeOpen(false)}
                    />
                    <div style={{
                      position: "absolute", top: "calc(100% + 6px)", right: 0,
                      zIndex: 99,
                      background: "var(--surface)",
                      border: "1px solid var(--border)",
                      borderRadius: "var(--radius-lg)",
                      padding: "4px",
                      minWidth: 120,
                      boxShadow: "0 8px 24px rgba(0,0,0,0.18)",
                    }}>
                      {(["dark", "light", "system"] as Theme[]).map(t => (
                        <button
                          key={t}
                          onClick={() => handleTheme(t)}
                          style={{
                            width: "100%",
                            display: "flex", alignItems: "center", gap: 8,
                            padding: "7px 10px",
                            borderRadius: "var(--radius-md)",
                            fontSize: 13,
                            fontFamily: "Inter, sans-serif",
                            background: theme === t ? "var(--raised)" : "transparent",
                            color: theme === t ? "var(--ink)" : "var(--muted)",
                            transition: "background 0.12s, color 0.12s",
                            textAlign: "left",
                          }}
                          onMouseEnter={e => { if (theme !== t) { e.currentTarget.style.background = "var(--raised)"; e.currentTarget.style.color = "var(--ink)"; }}}
                          onMouseLeave={e => { if (theme !== t) { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "var(--muted)"; }}}
                        >
                          <span style={{ fontSize: 12, minWidth: 14 }}>{THEME_ICONS[t]}</span>
                          <span style={{ textTransform: "capitalize" }}>{t}</span>
                          {theme === t && (
                            <span style={{ marginLeft: "auto", fontSize: 10, color: "var(--accent)" }}>✓</span>
                          )}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>

              {/* Tab switcher */}
              <div style={{
                display: "flex",
                background: "var(--raised)",
                borderRadius: "var(--radius-md)",
                padding: "3px",
                border: "1px solid var(--border)",
                gap: 2,
              }}>
                {(["save", "library", "insights"] as View[]).map(v => (
                  <button
                    key={v}
                    onClick={() => handleSwitch(v)}
                    aria-pressed={view === v}
                    style={{
                      padding: "5px 16px",
                      borderRadius: "var(--radius-sm)",
                      fontSize: 13,
                      fontWeight: view === v ? 500 : 400,
                      fontFamily: "Inter, sans-serif",
                      letterSpacing: "0.01em",
                      border: "none",
                      transition: "background 0.15s, color 0.15s",
                      background: view === v ? "var(--border-2)" : "transparent",
                      color:      view === v ? "var(--ink)"     : "var(--muted)",
                    }}
                  >
                    {v === "save" ? "Save" : v === "library" ? "Library" : "Insights"}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </nav>

        {/* ── MAIN ── */}
        <main style={{ flex: 1, visibility: mounted ? "visible" : "hidden" }}>
          <div style={view === "save"    ? {} : { display: "none" }}>
            <SaveView onSaved={e => { setNewEntry(e); setAllEntries(prev => prev.some(x => x.id === e.id) ? prev : [e, ...prev]); }} />
          </div>
          <div style={view === "library" ? {} : { display: "none" }}>
            <LibraryView newEntry={newEntry} cleanTitle={cleanDisplayTitle} onEntriesLoaded={handleEntriesLoaded} />
          </div>
          <div style={view === "insights" ? {} : { display: "none" }}>
            <InsightsView entries={allEntries} profile={{ name: userName, primaryDomain: "AWS" }} entriesLoaded={entriesLoaded} />
          </div>
        </main>

        {/* ── FOOTER ── */}
        <footer style={{ borderTop: "1px solid var(--border)" }}>
          <div style={{
            maxWidth: "var(--max-w)", margin: "0 auto",
            padding: "0.875rem var(--page-px)",
            display: "flex", alignItems: "center", justifyContent: "space-between",
            flexWrap: "wrap", gap: 8,
          }}>
<span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: "var(--faint)" }}>CurioStack · v2.0</span>
            <div style={{ display: "flex", alignItems: "center", gap: "1.5rem" }}>
              <a
                href="/bookmarklet"
                style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: "var(--faint)", transition: "color 0.15s" }}
                onMouseEnter={e => (e.currentTarget.style.color = "var(--accent)")}
                onMouseLeave={e => (e.currentTarget.style.color = "var(--faint)")}
              >
                bookmarklet ↗
              </a>
              <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: "var(--faint)" }}>
                Your curiosity, curated.
              </span>
            </div>
          </div>
        </footer>

        <style>{`
          @media (max-width: 600px) { .hide-mobile { display: none !important; } }
        `}</style>
      </div>
    </>
  );
}
