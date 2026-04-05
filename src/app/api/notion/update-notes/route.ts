import { NextRequest, NextResponse } from "next/server";
import { updateNotionNotes } from "@/lib/notion";

export async function POST(req: NextRequest) {
  try {
    const { notionId, notes, relatedLink } = await req.json();
    await updateNotionNotes(notionId, notes, relatedLink);
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    return NextResponse.json({ success: false, error: err instanceof Error ? err.message : "Update failed." }, { status: 500 });
  }
}
