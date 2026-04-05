import { NextRequest, NextResponse } from "next/server";
import { updateNotionStatus } from "@/lib/notion";
import type { UpdateStatusResponse, EntryStatus } from "@/types";

export async function POST(req: NextRequest): Promise<NextResponse<UpdateStatusResponse>> {
  try {
    const { notionId, status } = await req.json() as { notionId: string; status: EntryStatus };
    if (!notionId) {
      return NextResponse.json({ success: false, error: "notionId required." }, { status: 400 });
    }
    await updateNotionStatus(notionId, status);
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to update status.";
    console.error("[/api/notion/update-status]", message);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
