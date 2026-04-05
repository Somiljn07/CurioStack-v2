"use client";
import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { EntryRow }   from "./EntryRow";
import { StatsBar }   from "./StatsBar";
import { DOMAINS, UPDATE_TYPES, STATUSES, EMPTY_FILTERS } from "@/types";
import { computeStats } from "@/lib/notion";
import type { Domain, Entry, EntryStatus, LibraryFilters } from "@/types";

const PAGE_SIZE = 15;

const TIME_LABELS: Record<string, string> = {
  today: "Today", week: "This week", month: "This month", "3months": "Last 3 months", all: "All time",
};

function FilterPill({ label, color, onRemove }: { label: string; color?: string; onRemove: () => void }) {
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 5,
      padding: "3px 8px 3px 10px", borderRadius: 100,
      fontSize: 11, fontFamily: "Inter, sans-serif",
      background: color ? `${color}18` : "var(--raised)",
      border: `1px solid ${color ? color + "50" : "var(--border-2)"}`,
      color: color ?? "var(--muted)",
    }}>
      {label}
      <button onClick={onRemove} style={{ fontSize: 12, lineHeight: 1, background: "none", border: "none", cursor: "pointer", color: "inherit", opacity: 0.7, padding: 0 }}>✕</button>
    </span>
  );
}

function FilterDropdown({
  label, options, active, colors, onToggle, onClose,
}: {
  label: string; options: string[]; active: string[];
  colors?: Record<string, string>; onToggle: (v: string) => void; onClose: () => void;
}) {
  return (
    <>
      <div style={{ position: "fixed", inset: 0, zIndex: 198 }} onClick={onClose} />
      <div style={{
        position: "absolute", top: "calc(100% + 6px)", left: 0, zIndex: 199,
        background: "var(--surface)", border: "1px solid var(--border-2)",
        borderRadius: "var(--radius-lg)", padding: "6px",
        minWidth: 180, maxHeight: 280, overflowY: "auto",
        boxShadow: "0 8px 24px rgba(0,0,0,0.2)",
      }}>
        {options.map(opt => {
          const isActive = active.includes(opt);
          const col = colors?.[opt];
          return (
            <button key={opt} onClick={() => onToggle(opt)}
              style={{
                width: "100%", display: "flex", alignItems: "center", gap: 8,
                padding: "7px 10px", borderRadius: "var(--radius-md)",
                fontSize: 12, fontFamily: "Inter, sans-serif",
                background: isActive ? "var(--raised)" : "transparent",
                color: isActive ? "var(--ink)" : "var(--muted)",
                border: "none", cursor: "pointer", textAlign: "left",
                transition: "background 0.1s, color 0.1s",
              }}
              onMouseEnter={e => { if (!isActive) { e.currentTarget.style.background = "var(--raised)"; e.currentTarget.style.color = "var(--ink)"; }}}
              onMouseLeave={e => { if (!isActive) { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "var(--muted)"; }}}
            >
              {col && <span style={{ width: 7, height: 7, borderRadius: "50%", background: col, flexShrink: 0 }} />}
              <span style={{ flex: 1 }}>{opt}</span>
              {isActive && <span style={{ fontSize: 10, color: "var(--accent)" }}>✓</span>}
            </button>
          );
        })}
      </div>
    </>
  );
}

const DOMAIN_COLORS: Record<string, string> = {
  AWS: "#E8872A", Databricks: "#E0527A", Kubernetes: "#4A8AC4",
  Azure: "#6A8ED0", "AI/ML": "#9070F0", DevOps: "#38B89A",
  Architecture: "#E0A030", Personal: "#60A870", Other: "#888892",
};

export function LibraryView({
  newEntry, cleanTitle, onEntriesLoaded,
}: {
  newEntry: Entry | null;
  cleanTitle?: (t: string) => string;
  onEntriesLoaded?: (entries: Entry[]) => void;
}) {
  const [entries,  setEntries]  = useState<Entry[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState("");
  const [query,    setQuery]    = useState("");
  const [sortAsc,  setSortAsc]  = useState(false);
  const [filters,  setFilters]  = useState<LibraryFilters>(EMPTY_FILTERS);
  const [openFilter, setOpenFilter] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    (async () => {
      try {
        const res  = await fetch("/api/entries");
        const data = await res.json();
        if (!res.ok || !data.success) throw new Error(data.error);
        setEntries(data.entries);
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : "Could not load library.");
      } finally { setLoading(false); }
    })();
  }, []);

  useEffect(() => {
    if (!newEntry) return;
    setEntries(prev => prev.some(e => e.id === newEntry.id) ? prev : [newEntry, ...prev]);
  }, [newEntry]);

  useEffect(() => {
    if (entries.length > 0) onEntriesLoaded?.(entries);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entries]);

  function handleStatusChange(id: string, status: EntryStatus) {
    setEntries(prev => prev.map(e => e.id === id ? { ...e, status } : e));
  }

  function handleNotesUpdate(id: string, notes: string, relatedLink: string) {
    setEntries(prev => prev.map(e => e.id === id ? { ...e, notes, relatedLink } : e));
  }

  const stats = useMemo(() => computeStats(entries), [entries]);

  // ── Filter logic ──────────────────────────────────────────────────────────
  const filtered = useMemo(() => {
    let list = [...entries];
    if (!sortAsc) list = list; // already newest first from Notion
    else list = [...list].reverse();

    // Domain filter (OR within)
    if (filters.domains.length > 0)
      list = list.filter(e => filters.domains.includes(e.domain));

    // Update type filter (OR within)
    if (filters.updateTypes.length > 0)
      list = list.filter(e => filters.updateTypes.includes(e.updateType));

    // Status filter (OR within)
    if (filters.statuses.length > 0)
      list = list.filter(e => filters.statuses.includes(e.status ?? "Unread"));

    // Time range filter
    if (filters.timeRange !== "all") {
      const now  = new Date();
      const days: Record<string, number> = { today: 1, week: 7, month: 30, "3months": 90 };
      const cutoff = new Date(now);
      cutoff.setDate(now.getDate() - (days[filters.timeRange] ?? 999));
      list = list.filter(e => e.date && new Date(e.date) >= cutoff);
    }

    // Text search (across all fields)
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter(e =>
        (e.title + " " + e.oneLine + " " + e.notes + " " + e.domain + " " + e.service)
          .toLowerCase().includes(q)
      );
    }

    return list;
  }, [entries, filters, query, sortAsc]);

  // ── Infinite scroll ───────────────────────────────────────────────────────
  const handleObserver = useCallback((entries: IntersectionObserverEntry[]) => {
    if (entries[0].isIntersecting) setVisibleCount(p => p + PAGE_SIZE);
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(handleObserver, { threshold: 0.1 });
    if (loadMoreRef.current) observer.observe(loadMoreRef.current);
    return () => observer.disconnect();
  }, [handleObserver]);

  // Reset visible count when filters change
  useEffect(() => { setVisibleCount(PAGE_SIZE); }, [filters, query, sortAsc]);

  const visibleEntries = filtered.slice(0, visibleCount);
  const hasMore = visibleCount < filtered.length;

  // ── Filter helpers ────────────────────────────────────────────────────────
  function toggleFilter(dim: keyof Pick<LibraryFilters, "domains" | "updateTypes" | "statuses">, val: string) {
    setFilters(prev => {
      const arr = prev[dim] as string[];
      return { ...prev, [dim]: arr.includes(val) ? arr.filter(x => x !== val) : [...arr, val] };
    });
  }

  function clearAll() { setFilters(EMPTY_FILTERS); setQuery(""); }

  const hasActiveFilters = filters.domains.length > 0 || filters.updateTypes.length > 0 ||
    filters.statuses.length > 0 || filters.timeRange !== "all";

  return (
    <div style={{ maxWidth: "var(--max-w)", margin: "0 auto", padding: "3rem var(--page-px) 5rem" }}>

      {/* ── Header ── */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16, marginBottom: "1.25rem", flexWrap: "wrap" }} className="animate-rise">
        <div>
          <h1 style={{ fontFamily: "'Instrument Serif', serif", fontSize: "clamp(2rem, 4vw, 2.8rem)", fontWeight: 400, color: "var(--ink)", letterSpacing: "-0.025em", lineHeight: 1.05, marginBottom: 4 }}>Library</h1>
          <p style={{ fontSize: 13, fontWeight: 300, color: "var(--faint)" }}>
            {loading ? "Loading…" : `${filtered.length} article${filtered.length !== 1 ? "s" : ""}${hasActiveFilters ? " · filtered" : ""}`}
          </p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <button onClick={() => setSortAsc(p => !p)} title={sortAsc ? "Showing oldest first" : "Showing newest first"}
            style={{ height: 32, padding: "0 12px", borderRadius: "var(--radius-md)", fontSize: 12, fontFamily: "Inter, sans-serif", background: "var(--raised)", border: "1px solid var(--border)", color: "var(--muted)", display: "flex", alignItems: "center", gap: 5, transition: "all 0.15s" }}
            onMouseEnter={e => { e.currentTarget.style.color = "var(--ink)"; e.currentTarget.style.borderColor = "var(--border-2)"; }}
            onMouseLeave={e => { e.currentTarget.style.color = "var(--muted)"; e.currentTarget.style.borderColor = "var(--border)"; }}>
            <span style={{ fontSize: 13 }}>{sortAsc ? "↑" : "↓"}</span>
            <span>{sortAsc ? "oldest" : "newest"}</span>
          </button>
          <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search articles…"
            style={{ height: 32, padding: "0 14px", borderRadius: "var(--radius-md)", border: "1px solid var(--border)", background: "var(--raised)", color: "var(--ink)", fontSize: 13, fontWeight: 300, outline: "none", width: 200 }}
            onFocus={e => (e.target.style.borderColor = "var(--border-2)")}
            onBlur={e  => (e.target.style.borderColor = "var(--border)")} />
        </div>
      </div>

      {!loading && !error && <StatsBar stats={stats} />}

      {/* ── Filter bar ── */}
      <div style={{ marginBottom: "1.5rem" }} className="animate-rise d1">
        {/* Filter trigger buttons */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: hasActiveFilters ? 10 : 0 }}>
          {/* Domain filter */}
          <div style={{ position: "relative" }}>
            <button onClick={() => setOpenFilter(p => p === "domain" ? null : "domain")}
              style={{ height: 30, padding: "0 12px", borderRadius: 100, fontSize: 12, fontFamily: "Inter, sans-serif", background: filters.domains.length > 0 ? "var(--accent-bg)" : "var(--raised)", border: `1px solid ${filters.domains.length > 0 ? "var(--accent)" : "var(--border-2)"}`, color: filters.domains.length > 0 ? "var(--accent)" : "var(--muted)", display: "flex", alignItems: "center", gap: 5, cursor: "pointer", transition: "all 0.15s" }}>
              Domain {filters.domains.length > 0 ? `(${filters.domains.length})` : "+"} ▾
            </button>
            {openFilter === "domain" && (
              <FilterDropdown label="Domain" options={DOMAINS} active={filters.domains} colors={DOMAIN_COLORS}
                onToggle={v => toggleFilter("domains", v)} onClose={() => setOpenFilter(null)} />
            )}
          </div>

          {/* Update type filter */}
          <div style={{ position: "relative" }}>
            <button onClick={() => setOpenFilter(p => p === "type" ? null : "type")}
              style={{ height: 30, padding: "0 12px", borderRadius: 100, fontSize: 12, fontFamily: "Inter, sans-serif", background: filters.updateTypes.length > 0 ? "var(--accent-bg)" : "var(--raised)", border: `1px solid ${filters.updateTypes.length > 0 ? "var(--accent)" : "var(--border-2)"}`, color: filters.updateTypes.length > 0 ? "var(--accent)" : "var(--muted)", display: "flex", alignItems: "center", gap: 5, cursor: "pointer", transition: "all 0.15s" }}>
              Type {filters.updateTypes.length > 0 ? `(${filters.updateTypes.length})` : "+"} ▾
            </button>
            {openFilter === "type" && (
              <FilterDropdown label="Type" options={UPDATE_TYPES} active={filters.updateTypes}
                onToggle={v => toggleFilter("updateTypes", v)} onClose={() => setOpenFilter(null)} />
            )}
          </div>

          {/* Status filter */}
          <div style={{ position: "relative" }}>
            <button onClick={() => setOpenFilter(p => p === "status" ? null : "status")}
              style={{ height: 30, padding: "0 12px", borderRadius: 100, fontSize: 12, fontFamily: "Inter, sans-serif", background: filters.statuses.length > 0 ? "var(--accent-bg)" : "var(--raised)", border: `1px solid ${filters.statuses.length > 0 ? "var(--accent)" : "var(--border-2)"}`, color: filters.statuses.length > 0 ? "var(--accent)" : "var(--muted)", display: "flex", alignItems: "center", gap: 5, cursor: "pointer", transition: "all 0.15s" }}>
              Status {filters.statuses.length > 0 ? `(${filters.statuses.length})` : "+"} ▾
            </button>
            {openFilter === "status" && (
              <FilterDropdown label="Status" options={STATUSES} active={filters.statuses}
                onToggle={v => toggleFilter("statuses", v)} onClose={() => setOpenFilter(null)} />
            )}
          </div>

          {/* Time range filter */}
          <div style={{ position: "relative" }}>
            <button onClick={() => setOpenFilter(p => p === "time" ? null : "time")}
              style={{ height: 30, padding: "0 12px", borderRadius: 100, fontSize: 12, fontFamily: "Inter, sans-serif", background: filters.timeRange !== "all" ? "var(--accent-bg)" : "var(--raised)", border: `1px solid ${filters.timeRange !== "all" ? "var(--accent)" : "var(--border-2)"}`, color: filters.timeRange !== "all" ? "var(--accent)" : "var(--muted)", display: "flex", alignItems: "center", gap: 5, cursor: "pointer", transition: "all 0.15s" }}>
              {filters.timeRange !== "all" ? TIME_LABELS[filters.timeRange] : "Time +"} ▾
            </button>
            {openFilter === "time" && (
              <>
                <div style={{ position: "fixed", inset: 0, zIndex: 198 }} onClick={() => setOpenFilter(null)} />
                <div style={{ position: "absolute", top: "calc(100% + 6px)", left: 0, zIndex: 199, background: "var(--surface)", border: "1px solid var(--border-2)", borderRadius: "var(--radius-lg)", padding: "6px", minWidth: 160, boxShadow: "0 8px 24px rgba(0,0,0,0.2)" }}>
                  {Object.entries(TIME_LABELS).map(([val, lbl]) => (
                    <button key={val} onClick={() => { setFilters(p => ({ ...p, timeRange: val as LibraryFilters["timeRange"] })); setOpenFilter(null); }}
                      style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "7px 10px", borderRadius: "var(--radius-md)", fontSize: 12, fontFamily: "Inter, sans-serif", background: filters.timeRange === val ? "var(--raised)" : "transparent", color: filters.timeRange === val ? "var(--ink)" : "var(--muted)", border: "none", cursor: "pointer" }}
                      onMouseEnter={e => { if (filters.timeRange !== val) { e.currentTarget.style.background = "var(--raised)"; e.currentTarget.style.color = "var(--ink)"; }}}
                      onMouseLeave={e => { if (filters.timeRange !== val) { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "var(--muted)"; }}}>
                      {lbl} {filters.timeRange === val && <span style={{ fontSize: 10, color: "var(--accent)" }}>✓</span>}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          {hasActiveFilters && (
            <button onClick={clearAll} style={{ height: 30, padding: "0 12px", borderRadius: 100, fontSize: 12, fontFamily: "Inter, sans-serif", background: "none", border: "1px solid var(--border)", color: "var(--faint)", cursor: "pointer", transition: "all 0.15s" }}
              onMouseEnter={e => { e.currentTarget.style.color = "var(--muted)"; e.currentTarget.style.borderColor = "var(--border-2)"; }}
              onMouseLeave={e => { e.currentTarget.style.color = "var(--faint)"; e.currentTarget.style.borderColor = "var(--border)"; }}>
              Clear all ✕
            </button>
          )}
        </div>

        {/* Active filter pills */}
        {hasActiveFilters && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {filters.domains.map(d => (
              <FilterPill key={d} label={d} color={DOMAIN_COLORS[d]}
                onRemove={() => toggleFilter("domains", d)} />
            ))}
            {filters.updateTypes.map(t => (
              <FilterPill key={t} label={t}
                onRemove={() => toggleFilter("updateTypes", t)} />
            ))}
            {filters.statuses.map(s => (
              <FilterPill key={s} label={s}
                onRemove={() => toggleFilter("statuses", s)} />
            ))}
            {filters.timeRange !== "all" && (
              <FilterPill label={TIME_LABELS[filters.timeRange]}
                onRemove={() => setFilters(p => ({ ...p, timeRange: "all" }))} />
            )}
          </div>
        )}
      </div>

      {/* ── Divider ── */}
      <div style={{ borderTop: "1px solid var(--border)", marginBottom: "0.5rem" }} />

      {/* ── States ── */}
      {loading && (
        <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
          {[...Array(5)].map((_, i) => (
            <div key={i} style={{ padding: "1.25rem 0", borderBottom: "1px solid var(--border)" }}>
              <div style={{ display: "grid", gridTemplateColumns: "48px 1fr auto", gap: "0 1rem", alignItems: "start" }}>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                  <div className="skeleton" style={{ height: 9, width: 28, marginBottom: 4 }} />
                  <div className="skeleton" style={{ height: 22, width: 24 }} />
                </div>
                <div>
                  <div className="skeleton" style={{ height: 9, width: 64, marginBottom: 8 }} />
                  <div className="skeleton" style={{ height: 18, width: "70%", marginBottom: 6 }} />
                  <div className="skeleton" style={{ height: 13, width: "100%", marginBottom: 4 }} />
                  <div className="skeleton" style={{ height: 13, width: "80%" }} />
                </div>
                <div className="skeleton" style={{ height: 32, width: 64 }} />
              </div>
            </div>
          ))}
        </div>
      )}

      {error && (
        <div style={{ padding: "2rem", textAlign: "center", color: "var(--danger)", fontSize: 13 }}>{error}</div>
      )}

      {/* ── Empty states ── */}
      {!loading && !error && filtered.length === 0 && (
        <div style={{ paddingTop: "5rem", paddingBottom: "5rem", textAlign: "center" }} className="animate-rise">
          {entries.length === 0 ? (
            <>
              <div style={{ width: 64, height: 64, borderRadius: "var(--radius-xl)", background: "var(--raised)", border: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1.5rem", fontSize: 22, color: "var(--faint)" }}>◎</div>
              <p style={{ fontFamily: "'Instrument Serif', serif", fontSize: "1.4rem", color: "var(--ink)", marginBottom: "0.5rem" }}>Your stack is empty</p>
              <p style={{ fontSize: 13, fontWeight: 300, color: "var(--faint)", marginBottom: "1.5rem", lineHeight: 1.6 }}>Save your first article to start building<br />your knowledge base.</p>
              <p style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: "var(--accent)", letterSpacing: "0.08em", textTransform: "uppercase" }}>Knowledge that compounds, one article at a time.</p>
            </>
          ) : (
            <>
              <p style={{ fontSize: "2rem", color: "var(--border-2)", marginBottom: "1rem" }}>∅</p>
              <p style={{ fontSize: 13, fontWeight: 300, color: "var(--faint)" }}>Nothing matches your filters.</p>
              <button onClick={clearAll} style={{ marginTop: "1rem", fontSize: 12, color: "var(--muted)", textDecoration: "underline", textUnderlineOffset: 3, background: "none", border: "none", cursor: "pointer" }}>Clear filters</button>
            </>
          )}
        </div>
      )}

      {/* ── Article list ── */}
      {!loading && !error && filtered.length > 0 && (
        <div>
          {visibleEntries.map((entry, i) => {
            const related = entries.filter(e => e.id !== entry.id && e.domain === entry.domain).slice(0, 3);
            return (
              <EntryRow
                key={entry.id} entry={entry} index={i}
                cleanTitle={cleanTitle}
                onStatusChange={handleStatusChange}
                onNotesUpdate={handleNotesUpdate}
                related={related}
              />
            );
          })}

          {/* Infinite scroll sentinel */}
          <div ref={loadMoreRef} style={{ height: 1 }} />

          {/* Load more indicator */}
          {hasMore && (
            <div style={{ textAlign: "center", padding: "2rem 0" }}>
              <div style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 12, color: "var(--faint)", fontFamily: "'JetBrains Mono', monospace" }}>
                <span style={{ width: 14, height: 14, borderRadius: "50%", border: "1.5px solid var(--border-2)", borderTopColor: "var(--accent)", display: "inline-block", animation: "spin 0.8s linear infinite" }} />
                Loading more…
              </div>
            </div>
          )}

          {!hasMore && filtered.length > PAGE_SIZE && (
            <p style={{ textAlign: "center", padding: "2rem 0", fontSize: 11, color: "var(--faint)", fontFamily: "'JetBrains Mono', monospace" }}>
              All {filtered.length} articles loaded
            </p>
          )}
        </div>
      )}
    </div>
  );
}
