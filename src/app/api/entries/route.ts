import { NextResponse } from "next/server";
import { fetchFromNotion } from "@/lib/notion";
import type { EntriesResponse } from "@/types";

export async function GET(): Promise<NextResponse<EntriesResponse>> {
  try {
    const entries = await fetchFromNotion();
    return NextResponse.json({ success: true, entries });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Could not load entries.";
    console.error("[/api/entries]", message);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
