import { NextRequest, NextResponse } from "next/server";
import { createNotionPage } from "@/lib/notion";
import type { Entry, CreateNotionPageResponse } from "@/types";

export async function POST(req: NextRequest): Promise<NextResponse<CreateNotionPageResponse>> {
  try {
    const entry = await req.json() as Entry;
    if (!entry.notionId) {
      return NextResponse.json({ success: false, error: "No Notion ID on this entry." }, { status: 400 });
    }
    const pageUrl = await createNotionPage(entry);
    return NextResponse.json({ success: true, pageUrl });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to create Notion page.";
    console.error("[/api/notion/create-page]", message);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
