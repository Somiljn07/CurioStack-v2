"use client";
import { useState, useEffect, useRef } from "react";
import { SetupGuide }   from "./SetupGuide";
import { ProgressBar }  from "./ProgressBar";
import { Toast }        from "./Toast";
import { DOMAINS, CONTENT_TYPES, IMAGE_LABELS } from "@/types";
import { getUrlHistory, addUrlToHistory, getUrlSavedDate, recordUrlDate } from "@/lib/urlHistory";
import type { Domain, ContentType, ImageLabel, Entry } from "@/types";

const WRAP: React.CSSProperties = { maxWidth: "var(--max-w)", margin: "0 auto", padding: "0 var(--page-px)" };

function Label({ children }: { children: React.ReactNode }) {
  return (
    <span style={{ display: "block", fontFamily: "'JetBrains Mono', monospace", fontSize: 10, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 8 }}>
      {children}
    </span>
  );
}

const DOMAIN_COLORS: Record<string, string> = {
  AWS: "#E8872A", Databricks: "#E0527A", Kubernetes: "#4A8AC4",
  Azure: "#6A8ED0", "AI/ML": "#9070F0", DevOps: "#38B89A",
  Architecture: "#E0A030", Personal: "#60A870", Other: "#888892",
};

export function SaveView({ onSaved }: { onSaved: (e: Entry) => void }) {
  const [contentType,  setContentType]  = useState<ContentType>("Link");
  const [url,          setUrl]          = useState("");
  const [domain,       setDomain]       = useState<Domain>("AWS");
  const [notes,        setNotes]        = useState("");
  const [relatedLink,  setRelatedLink]  = useState("");
  const [pastedContent,setPastedContent] = useState("");
  const [imageFile,    setImageFile]    = useState<File | null>(null);
  const [imageLabel,   setImageLabel]   = useState<ImageLabel>("Architecture Diagram");
  const [imageTitle,   setImageTitle]   = useState("");
  const [pasteSource,    setPasteSource]    = useState<import("@/types").PasteSource | undefined>();
  const [formattedContent, setFormattedContent] = useState("");
  const [formatting,       setFormatting]       = useState(false);
  const [loading,      setLoading]      = useState(false);
  const [error,        setError]        = useState("");
  const [toast,        setToast]        = useState<{ entry: Entry; notionFailed?: boolean } | null>(null);
  const [urlHistory,   setUrlHistory]   = useState<string[]>([]);
  const [dupWarning,   setDupWarning]   = useState<string | null>(null);

  const urlInputRef  = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { setUrlHistory(getUrlHistory()); }, []);

  // Cmd+K shortcut
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        urlInputRef.current?.focus();
        urlInputRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function handleUrlChange(val: string) {
    setUrl(val);
    setError("");
    if (val.trim().length > 10) setDupWarning(getUrlSavedDate(val.trim()));
    else setDupWarning(null);
  }

  async function handleSubmit(force = false) {
    if (loading) return;
    if (contentType === "Link" && !url.trim()) { setError("URL is required."); return; }
    if (contentType === "Paste Content" && !pastedContent.trim()) { setError("Paste your content first."); return; }
    if (contentType === "Image"   && !imageFile && !imageTitle.trim()) { setError("Add a title for the image."); return; }
    if (!force && dupWarning) return;

    setLoading(true); setError("");

    try {
      let imageKey: string | undefined;

      // Upload image to S3 if provided
      if (contentType === "Image" && imageFile) {
        const ext = imageFile.name.split(".").pop() ?? "jpg";
        const uploadRes = await fetch("/api/upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contentType: imageFile.type, extension: ext }),
        });
        const uploadData = await uploadRes.json();
        if (uploadData.success && uploadData.uploadUrl) {
          await fetch(uploadData.uploadUrl, { method: "PUT", body: imageFile, headers: { "Content-Type": imageFile.type } });
          imageKey = uploadData.key;
        }
      }

      const res  = await fetch("/api/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url:            contentType !== "Image" && contentType !== "Paste Content" ? url.trim() : undefined,
          domain,
          notes:          notes.trim(),
          relatedLink:    relatedLink.trim() || undefined,
          contentType,
          pastedContent:  contentType === "Paste Content" ? (formattedContent || pastedContent).trim() : undefined,
          imageKey,
          imageLabel:     contentType === "Image" ? imageLabel : undefined,
          title:          contentType === "Image" ? imageTitle.trim() : undefined,
        }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error || "Something went wrong.");

      const entry: Entry = data.entry;
      if (url.trim()) { addUrlToHistory(url.trim()); recordUrlDate(url.trim(), entry.date); setUrlHistory(getUrlHistory()); }
      setDupWarning(null);
      onSaved(entry);
      setToast({ entry, notionFailed: !!data.notionFailed });
      // Reset form
      setUrl(""); setNotes(""); setRelatedLink(""); setPastedContent(""); setFormattedContent(""); setImageFile(null); setImageTitle(""); setPasteSource(undefined);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unexpected error.");
    } finally {
      setLoading(false);
    }
  }

  async function handleFormat() {
    const raw = pastedContent.trim();
    if (!raw || formatting) return;
    setFormatting(true);
    try {
      const res  = await fetch("/api/format", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: raw, source: pasteSource }),
      });
      const data = await res.json();
      if (data.success && data.formatted) setFormattedContent(data.formatted);
    } catch { /* silently ignore */ }
    finally { setFormatting(false); }
  }

  const canSubmit = !loading && (
    (contentType === "Article"  && url.trim().length > 0 && !dupWarning) ||
    (contentType === "Paste Content" && pastedContent.trim().length > 0) ||
    (contentType === "Image"    && imageTitle.trim().length > 0) ||
    (contentType === "LinkedIn" && url.trim().length > 0 && !dupWarning) ||
    (contentType === "Video"    && url.trim().length > 0)
  );

  return (
    <>
      <SetupGuide />
      <div style={{ ...WRAP, paddingTop: "2.5rem", paddingBottom: "2rem" }}>
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: "2.5rem", alignItems: "start" }} className="save-grid">

          {/* ── LEFT: Hero ── */}
          <div>
            <p className="animate-rise" style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--accent)", marginBottom: "1rem" }}>
              Your curiosity, curated.
            </p>
            <h1 className="animate-rise d1" style={{ fontFamily: "'Instrument Serif', serif", fontSize: "clamp(2.2rem, 4vw, 3.5rem)", fontWeight: 400, color: "var(--ink)", lineHeight: 1.1, letterSpacing: "-0.025em", marginBottom: "1.25rem" }}>
              The update you<br />miss today becomes<br />the gap{" "}
              <em style={{ color: "var(--accent)", fontStyle: "italic" }}>tomorrow.</em>
            </h1>
            <p className="animate-rise d2" style={{ fontSize: 14, fontWeight: 300, color: "var(--muted)", lineHeight: 1.75, marginBottom: "1.25rem", maxWidth: 400 }}>
              Paste any URL, content, or upload an image. CurioStack tags it intelligently and organises your knowledge automatically.
            </p>
            <div className="animate-rise d3" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              {[
                { n: "01", title: "Save anything",    desc: "URLs, pasted content, images" },
                { n: "02", title: "Auto-organised",   desc: "AI tags domain, service, type" },
                { n: "03", title: "Daily insights",   desc: "Know what to explore next" },
              ].map(step => (
                <div key={step.n} style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
                  <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 9, color: "var(--faint)", paddingTop: 1, minWidth: 20, letterSpacing: "0.06em" }}>{step.n}</span>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 500, color: "var(--ink)", marginBottom: 2 }}>{step.title}</div>
                    <div style={{ fontSize: 12, fontWeight: 300, color: "var(--muted)" }}>{step.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ── RIGHT: Form ── */}
          <div className="animate-rise d2 form-glass-card" style={{ background: "var(--glass-bg)", border: "1px solid var(--glass-border)", borderRadius: "var(--radius-xl)", padding: "1.75rem", backdropFilter: "blur(20px)", WebkitBackdropFilter: "blur(20px)", boxShadow: "var(--glass-shadow)" }}>

            {/* Content type selector */}
            <div style={{ marginBottom: "1.375rem" }}>
              <Label>Content type</Label>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {(["Link", "Paste Content", "Image", "Video"] as ContentType[]).map(ct => (
                  <button key={ct} type="button" onClick={() => { setContentType(ct); setError(""); }}
                    style={{
                      padding: "5px 12px", borderRadius: 100, fontSize: 12,
                      fontFamily: "Inter, sans-serif",
                      background: contentType === ct ? "var(--accent-bg)" : "var(--raised)",
                      border: `1px solid ${contentType === ct ? "var(--accent)" : "var(--border-2)"}`,
                      color: contentType === ct ? "var(--accent)" : "var(--muted)",
                      transition: "all 0.15s", cursor: "pointer",
                    }}>
                    {ct}
                  </button>
                ))}
              </div>
            </div>

            {/* URL input (Article / LinkedIn / Video) */}
            {(contentType === "Link" || contentType === "Video") && (
              <div style={{ marginBottom: "1.375rem" }}>
                <label htmlFor="article-url"><Label>URL</Label></label>
                {urlHistory.length > 0 && <datalist id="url-hist">{urlHistory.map(u => <option key={u} value={u} />)}</datalist>}
                <input id="article-url" ref={urlInputRef} type="url"
                  list={urlHistory.length > 0 ? "url-hist" : undefined}
                  value={url} onChange={e => handleUrlChange(e.target.value)}
                  disabled={loading} autoComplete="off"
                  placeholder={contentType === "Video" ? "https://youtube.com/..." : "https://aws.amazon.com/blogs/…"}
                  style={{ width: "100%", height: 40, padding: "0 14px", background: "var(--input-bg)", border: `1.5px solid ${dupWarning ? "var(--danger-border)" : "var(--input-border)"}`, borderRadius: "var(--radius-md)", color: "var(--ink)", outline: "none", transition: "border-color 0.15s", fontWeight: 300 }}
                  onFocus={e => (e.target.style.borderColor = dupWarning ? "var(--danger)" : "var(--accent)")}
                  onBlur={e  => (e.target.style.borderColor = dupWarning ? "var(--danger-border)" : url ? "var(--border-2)" : "var(--input-border)")}
                />
                {dupWarning && (
                  <div style={{ marginTop: 8, padding: "9px 12px", borderRadius: "var(--radius-md)", background: "var(--danger-bg)", border: "1px solid var(--danger-border)", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                    <span style={{ fontSize: 12, color: "var(--danger)", fontWeight: 300 }}>Already saved on {dupWarning}</span>
                    <button type="button" onClick={() => { setDupWarning(null); handleSubmit(true); }}
                      style={{ fontSize: 11, color: "var(--danger)", textDecoration: "underline", background: "none", border: "none", cursor: "pointer" }}>
                      Save anyway
                    </button>
                  </div>
                )}
                {urlHistory.length > 0 && !dupWarning && (
                  <p style={{ marginTop: 5, fontSize: 10, color: "var(--faint)", fontFamily: "'JetBrains Mono', monospace" }}>↑ {urlHistory.length} recent URLs</p>
                )}
              </div>
            )}

            {/* Paste content — full section */}
            {contentType === "Paste Content" && (
              <>
                {/* Text content */}
                <div style={{ marginBottom: "1.375rem" }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                    <Label>Content</Label>
                    {pastedContent.trim().length > 40 && !formattedContent && (
                      <button type="button" onClick={handleFormat} disabled={formatting}
                        style={{ fontSize: 10, fontFamily: "'JetBrains Mono', monospace", letterSpacing: "0.06em", padding: "3px 10px", borderRadius: 100, background: formatting ? "var(--raised)" : "var(--accent-bg)", border: `1px solid ${formatting ? "var(--border)" : "var(--accent)"}`, color: formatting ? "var(--faint)" : "var(--accent)", cursor: formatting ? "wait" : "pointer", transition: "all 0.15s", display: "flex", alignItems: "center", gap: 5 }}>
                        {formatting ? (
                          <><span style={{ width: 8, height: 8, borderRadius: "50%", border: "1.5px solid transparent", borderTopColor: "var(--accent)", display: "inline-block", animation: "spin 0.7s linear infinite" }} />formatting...</>
                        ) : "✦ AI format"}
                      </button>
                    )}
                    {formattedContent && (
                      <button type="button" onClick={() => setFormattedContent("")}
                        style={{ fontSize: 10, fontFamily: "'JetBrains Mono', monospace", padding: "3px 10px", borderRadius: 100, background: "var(--raised)", border: "1px solid var(--border)", color: "var(--faint)", cursor: "pointer" }}>
                        ↩ revert
                      </button>
                    )}
                  </div>
                  <textarea
                    value={formattedContent || pastedContent}
                    onChange={e => { if (formattedContent) setFormattedContent(e.target.value); else setPastedContent(e.target.value); }}
                    disabled={loading} rows={7}
                    placeholder="Paste article text, LinkedIn post, newsletter, anything behind a paywall..."
                    style={{ width: "100%", padding: "10px 14px", background: "var(--input-bg)", border: `1.5px solid ${formattedContent ? "var(--accent)" : "var(--input-border)"}`, borderRadius: "var(--radius-md)", color: "var(--ink)", outline: "none", resize: "vertical", lineHeight: 1.7, transition: "border-color 0.15s", fontWeight: 300, fontSize: "inherit" }}
                    onFocus={e => (e.target.style.borderColor = "var(--accent)")}
                    onBlur={e  => (e.target.style.borderColor = formattedContent ? "var(--accent)" : "var(--input-border)")}
                  />
                  {formattedContent && (
                    <p style={{ marginTop: 5, fontSize: 10, color: "var(--accent)", fontFamily: "'JetBrains Mono', monospace", letterSpacing: "0.04em" }}>
                      ✦ AI formatted — edit freely
                    </p>
                  )}
                </div>

                {/* Source tag */}
                <div style={{ marginBottom: "1.375rem" }}>
                  <Label>Source <span style={{ fontFamily: "Inter", textTransform: "none", letterSpacing: 0, fontSize: 10 }}>— optional</span></Label>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {(["LinkedIn", "Twitter/X", "Newsletter", "Blog", "Other"] as import("@/types").PasteSource[]).map(src => (
                      <button key={src} type="button"
                        onClick={() => setPasteSource(s => s === src ? undefined : src)}
                        style={{ padding: "5px 12px", borderRadius: 100, fontSize: 11, fontFamily: "Inter, sans-serif", background: pasteSource === src ? "var(--accent-bg)" : "var(--raised)", border: `1px solid ${pasteSource === src ? "var(--accent)" : "var(--border-2)"}`, color: pasteSource === src ? "var(--accent)" : "var(--muted)", cursor: "pointer", transition: "all 0.15s" }}>
                        {src}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Optional image */}
                <div style={{ marginBottom: "1.375rem" }}>
                  <Label>Attach image <span style={{ fontFamily: "Inter", textTransform: "none", letterSpacing: 0, fontSize: 10 }}>— optional, uploads to S3</span></Label>
                  <input type="file" ref={fileInputRef} accept="image/*"
                    onChange={e => setImageFile(e.target.files?.[0] ?? null)}
                    style={{ display: "none" }} />
                  <div tabIndex={0}
                    onPaste={e => { const item = Array.from(e.clipboardData.items).find(i => i.type.startsWith("image/")); if (item) { const f = item.getAsFile(); if (f) setImageFile(f); }}}
                    onDrop={e => { e.preventDefault(); const f = Array.from(e.dataTransfer.files).find(f => f.type.startsWith("image/")); if (f) setImageFile(f); }}
                    onDragOver={e => e.preventDefault()}
                    onClick={() => fileInputRef.current?.click()}
                    style={{ width: "100%", minHeight: 64, borderRadius: "var(--radius-md)", border: `2px dashed ${imageFile ? "var(--accent)" : "var(--border-2)"}`, background: imageFile ? "var(--accent-bg)" : "var(--raised)", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, cursor: "pointer", transition: "all 0.15s", outline: "none" }}>
                    {imageFile ? (
                      <span style={{ fontSize: 12, color: "var(--accent)", fontWeight: 500 }}>✓ {imageFile.name}</span>
                    ) : (
                      <span style={{ fontSize: 12, color: "var(--faint)", fontFamily: "'JetBrains Mono', monospace" }}>
                        Click · Ctrl+V · drag & drop
                      </span>
                    )}
                  </div>
                  {imageFile && (
                    <button type="button" onClick={() => setImageFile(null)}
                      style={{ marginTop: 4, fontSize: 11, color: "var(--faint)", background: "none", border: "none", cursor: "pointer" }}
                      onMouseEnter={e => (e.currentTarget.style.color = "var(--danger)")}
                      onMouseLeave={e => (e.currentTarget.style.color = "var(--faint)")}>
                      ✕ remove image
                    </button>
                  )}
                </div>
              </>
            )}

            {/* Image upload */}
            {contentType === "Image" && (
              <>
                <div style={{ marginBottom: "1.375rem" }}>
                  <Label>Image title / your label</Label>
                  <input type="text" value={imageTitle} onChange={e => setImageTitle(e.target.value)}
                    disabled={loading} placeholder="e.g. AWS 3-Tier Architecture Diagram"
                    style={{ width: "100%", height: 40, padding: "0 14px", background: "var(--input-bg)", border: "1.5px solid var(--input-border)", borderRadius: "var(--radius-md)", color: "var(--ink)", outline: "none", fontWeight: 300 }}
                    onFocus={e => (e.target.style.borderColor = "var(--accent)")}
                    onBlur={e  => (e.target.style.borderColor = "var(--input-border)")}
                  />
                </div>
                <div style={{ marginBottom: "1.375rem" }}>
                  <Label>Image type</Label>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {IMAGE_LABELS.map(lbl => (
                      <button key={lbl} type="button" onClick={() => setImageLabel(lbl)}
                        style={{ padding: "5px 10px", borderRadius: 100, fontSize: 11, fontFamily: "Inter, sans-serif", background: imageLabel === lbl ? "var(--accent-bg)" : "var(--raised)", border: `1px solid ${imageLabel === lbl ? "var(--accent)" : "var(--border-2)"}`, color: imageLabel === lbl ? "var(--accent)" : "var(--muted)", cursor: "pointer", transition: "all 0.15s" }}>
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>
                <div style={{ marginBottom: "1.375rem" }}>
                  <Label>Image — paste or upload</Label>
                  <input type="file" ref={fileInputRef} accept="image/*"
                    onChange={e => setImageFile(e.target.files?.[0] ?? null)}
                    style={{ display: "none" }} />
                  {/* Drop / paste zone */}
                  <div
                    tabIndex={0}
                    onPaste={e => {
                      const item = Array.from(e.clipboardData.items).find(i => i.type.startsWith("image/"));
                      if (item) { const f = item.getAsFile(); if (f) setImageFile(f); }
                    }}
                    onDrop={e => {
                      e.preventDefault();
                      const f = Array.from(e.dataTransfer.files).find(f => f.type.startsWith("image/"));
                      if (f) setImageFile(f);
                    }}
                    onDragOver={e => e.preventDefault()}
                    style={{
                      width: "100%", minHeight: 88,
                      borderRadius: "var(--radius-md)",
                      border: `2px dashed ${imageFile ? "var(--accent)" : "var(--border-2)"}`,
                      background: imageFile ? "var(--accent-bg)" : "var(--raised)",
                      display: "flex", flexDirection: "column",
                      alignItems: "center", justifyContent: "center",
                      gap: 6, cursor: "pointer", transition: "all 0.15s",
                      outline: "none",
                    }}
                    onClick={() => fileInputRef.current?.click()}
                    onFocus={e => (e.currentTarget.style.borderColor = "var(--accent)")}
                    onBlur={e => (e.currentTarget.style.borderColor = imageFile ? "var(--accent)" : "var(--border-2)")}
                  >
                    {imageFile ? (
                      <span style={{ fontSize: 13, color: "var(--accent)", fontWeight: 500 }}>✓ {imageFile.name}</span>
                    ) : (
                      <>
                        <span style={{ fontSize: 13, color: "var(--faint)" }}>Click to upload</span>
                        <span style={{ fontSize: 11, color: "var(--faint)", fontWeight: 300, fontFamily: "'JetBrains Mono', monospace" }}>
                          or Ctrl+V to paste · or drag & drop
                        </span>
                      </>
                    )}
                  </div>
                  {imageFile && (
                    <button type="button" onClick={() => setImageFile(null)}
                      style={{ marginTop: 6, fontSize: 11, color: "var(--faint)", background: "none", border: "none", cursor: "pointer" }}
                      onMouseEnter={e => (e.currentTarget.style.color = "var(--danger)")}
                      onMouseLeave={e => (e.currentTarget.style.color = "var(--faint)")}>
                      ✕ remove
                    </button>
                  )}
                </div>
              </>
            )}

            {/* Domain */}
            <div style={{ marginBottom: "1.375rem" }}>
              <Label>Domain</Label>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {DOMAINS.map(d => {
                  const col = DOMAIN_COLORS[d] ?? "#888";
                  const sel = domain === d;
                  return (
                    <button key={d} type="button" onClick={() => setDomain(d)}
                      style={{ padding: "5px 12px", borderRadius: 100, fontSize: 12, fontFamily: "Inter, sans-serif", display: "inline-flex", alignItems: "center", gap: 6, background: sel ? `${col}18` : "var(--raised)", border: `1px solid ${sel ? col : "var(--border-2)"}`, color: sel ? col : "var(--muted)", cursor: "pointer", transition: "all 0.15s" }}
                      onMouseEnter={e => { if (!sel) { e.currentTarget.style.borderColor = col; e.currentTarget.style.color = col; }}}
                      onMouseLeave={e => { if (!sel) { e.currentTarget.style.borderColor = "var(--border-2)"; e.currentTarget.style.color = "var(--muted)"; }}}>
                      <span style={{ width: 6, height: 6, borderRadius: "50%", background: col, display: "inline-block", flexShrink: 0 }} />
                      {d}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Notes */}
            <div style={{ marginBottom: "1.375rem" }}>
              <Label>Notes <span style={{ fontFamily: "Inter", textTransform: "none", letterSpacing: 0, fontSize: 10 }}>— optional</span></Label>
              <textarea value={notes} onChange={e => setNotes(e.target.value)} disabled={loading} rows={2}
                placeholder="Why does this matter? What should you investigate?"
                style={{ width: "100%", padding: "10px 14px", background: "var(--input-bg)", border: "1.5px solid var(--input-border)", borderRadius: "var(--radius-md)", color: "var(--ink)", outline: "none", resize: "none", lineHeight: 1.6, transition: "border-color 0.15s", fontWeight: 300 }}
                onFocus={e => (e.target.style.borderColor = "var(--accent)")}
                onBlur={e  => (e.target.style.borderColor = "var(--input-border)")}
              />
            </div>

            {/* Related link */}
            <div style={{ marginBottom: "1.375rem" }}>
              <Label>Related doc link <span style={{ fontFamily: "Inter", textTransform: "none", letterSpacing: 0, fontSize: 10 }}>— optional</span></Label>
              <input type="url" value={relatedLink} onChange={e => setRelatedLink(e.target.value)} disabled={loading}
                placeholder="https://docs.aws.amazon.com/..."
                style={{ width: "100%", height: 36, padding: "0 14px", background: "var(--input-bg)", border: "1.5px solid var(--input-border)", borderRadius: "var(--radius-md)", color: "var(--ink)", outline: "none", fontWeight: 300 }}
                onFocus={e => (e.target.style.borderColor = "var(--accent)")}
                onBlur={e  => (e.target.style.borderColor = "var(--input-border)")}
              />
            </div>

            {/* Submit */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingTop: "0.25rem", gap: 12 }}>
              <button type="button" disabled={!canSubmit} className="btn-save"
                onClick={() => handleSubmit(false)}
                style={{ display: "flex", alignItems: "center", gap: 8, height: 40, padding: "0 22px", borderRadius: "var(--radius-md)", fontSize: 14, fontWeight: 500, border: "none", cursor: canSubmit ? "pointer" : "not-allowed", background: canSubmit ? "var(--accent)" : "var(--raised)", color: canSubmit ? "var(--bg)" : "var(--faint)", transition: "background 0.15s, color 0.15s, transform 0.1s", boxShadow: canSubmit ? "0 2px 8px rgba(168,184,154,0.25)" : "none", opacity: canSubmit ? 1 : 0.5, whiteSpace: "nowrap", flexShrink: 0 }}>
                {loading ? (
                  <><span style={{ width: 14, height: 14, borderRadius: "50%", border: "2px solid transparent", borderTopColor: "var(--bg)", display: "inline-block", animation: "spin 0.7s linear infinite" }} />Saving…</>
                ) : (
                  <>Save <span style={{ opacity: 0.6, fontSize: 11 }}>↗</span></>
                )}
              </button>
              <span style={{ fontSize: 11, color: "var(--faint)", fontWeight: 300, textAlign: "right" }}>
                {contentType === "Image" ? "uploads to S3" : contentType === "Paste Content" ? "no scraping needed" : "fetches full article"}
              </span>
            </div>

            <ProgressBar active={loading} />
            {error && (
              <div style={{ marginTop: "1rem", padding: "11px 14px", borderRadius: "var(--radius-md)", fontSize: 13, fontWeight: 300, background: "var(--danger-bg)", border: "1px solid var(--danger-border)", color: "var(--danger)" }}>
                {error}
              </div>
            )}
          </div>
        </div>
        <style>{`@media (max-width: 720px) { .save-grid { grid-template-columns: 1fr !important; gap: 2.5rem !important; } }`}</style>
      </div>

      {toast && (
        <Toast entry={toast.entry} notionFailed={toast.notionFailed}
          onDismiss={() => setToast(null)}
          onViewSummary={() => setToast(null)}
        />
      )}
    </>
  );
}
