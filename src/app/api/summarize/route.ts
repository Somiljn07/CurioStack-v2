import { NextRequest, NextResponse } from "next/server";
import { fetchArticle }  from "@/lib/scraper";
import { extractTags }   from "@/lib/ai";
import { saveToNotion }  from "@/lib/notion";
import { todayISO }      from "@/lib/utils";
import type { SaveRequest, SaveResponse, Entry } from "@/types";

export async function POST(req: NextRequest): Promise<NextResponse<SaveResponse>> {
  try {
    const body = await req.json() as SaveRequest;
    const { url, domain, notes, contentType, pastedContent, imageKey, imageLabel, title: overrideTitle, relatedLink } = body;

    let title   = overrideTitle ?? "";
    let content = "";
    let readTime: number | undefined;

    // ── Fetch article content (only for URL-based entries) ──────────────────
    if (contentType === "Link" || contentType === "Video") {
      if (!url) return NextResponse.json({ success: false, error: "URL is required for this content type." }, { status: 400 });
      try {
        const fetched = await fetchArticle(url);
        title   = title || fetched.title;
        content = fetched.body;
        const wordCount = content.split(/\s+/).length;
        readTime = Math.max(1, Math.round(wordCount / 200));
      } catch (fetchErr) {
        // Fetch failed — continue with just the URL and title
        console.warn("[/api/summarize] Fetch failed:", fetchErr instanceof Error ? fetchErr.message : fetchErr);
      }
    }

    // ── For paste entries — use pasted content ──────────────────────────────
    if (contentType === "Paste Content" && pastedContent) {
      content = pastedContent;
      const wordCount = content.split(/\s+/).length;
      readTime = Math.max(1, Math.round(wordCount / 200));
    }

    // ── For image entries — title is the user's label ───────────────────────
    if (contentType === "Image") {
      title = overrideTitle || "Untitled Image";
    }

    // ── AI extraction — fast, lightweight, always runs ─────────────────────
    const extracted = await extractTags(
      title || url,
      url ?? "",
      domain ?? "Other",
      notes,
      content.slice(0, 500),
    );

    // ── Save to Notion ──────────────────────────────────────────────────────
    let notionId: string | undefined;
    let notionFailed = false;

    const entryData: Omit<Entry, "id" | "notionId" | "hasPage"> = {
      title:        title || extracted.oneLine || "Untitled",
      url:          url ?? "",
      domain:       domain ?? "Other",
      service:      extracted.service,
      updateType:   extracted.updateType,
      oneLine:      extracted.oneLine,
      notes:        notes ?? "",
      relatedLink:  relatedLink ?? "",
      contentType:  contentType ?? "Article",
      status:       "Unread",
      date:         todayISO(),
      imageKey:     imageKey,
      imageLabel:   imageLabel,
      pastedContent: contentType === "Paste" ? pastedContent : undefined,
      readTime,
      summary:      "",
    };

    try {
      notionId = await saveToNotion(entryData);
    } catch (notionErr) {
      notionFailed = true;
      console.error("[/api/summarize] Notion failed:", notionErr instanceof Error ? notionErr.message : notionErr);
    }

    const entry: Entry = {
      ...entryData,
      id:       notionId ?? `local-${Date.now()}`,
      notionId,
      hasPage:  false,
    };

    return NextResponse.json({ success: true, entry, notionFailed });

  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unexpected error.";
    console.error("[/api/summarize]", message);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
