import { NextRequest, NextResponse } from "next/server";
import { fetchArticle }    from "@/lib/scraper";
import { generateSummary } from "@/lib/ai";
import type { Domain } from "@/types";

export async function POST(req: NextRequest): Promise<NextResponse<{ success: boolean; summary?: string; error?: string }>> {
  try {
    const { url, domain, notes, pastedContent } = await req.json() as {
      url?:           string;
      domain:         Domain;
      notes?:         string;
      pastedContent?: string;
    };

    let title   = "";
    let body    = pastedContent ?? "";

    if (url && !pastedContent) {
      const fetched = await fetchArticle(url);
      title = fetched.title;
      body  = fetched.body;
    }

    const result = await generateSummary(title, url ?? "", body, domain, notes);
    return NextResponse.json({ success: true, summary: result.summary });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Summary generation failed.";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
