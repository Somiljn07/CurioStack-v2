import { NextRequest, NextResponse } from "next/server";
import { generateBriefHeadline } from "@/lib/ai";
import type { BriefResponse, Entry, KBStats } from "@/types";
import { DEFAULT_PROFILE } from "@/types";

export async function POST(req: NextRequest): Promise<NextResponse<BriefResponse>> {
  try {
    const { entries, stats, profile } = await req.json() as {
      entries: Entry[];
      stats:   KBStats;
      profile: { name: string; primaryDomain: string };
    };

    const name          = profile?.name          ?? DEFAULT_PROFILE.name;
    const primaryDomain = profile?.primaryDomain ?? DEFAULT_PROFILE.primaryDomain;

    // ── Include ALL actionable statuses — not just Unread ──────────────────
    // "To Action", "Watching", "Reading", "Unread" all belong in the brief
    const actionable = entries
      .filter(e =>
        e.status === "Unread"    ||
        e.status === "Reading"   ||
        e.status === "To Action" ||
        e.status === "Watching"
      )
      .sort((a, b) => {
        // Primary domain first
        const aPrimary = a.domain === primaryDomain ? 0 : 1;
        const bPrimary = b.domain === primaryDomain ? 0 : 1;
        if (aPrimary !== bPrimary) return aPrimary - bPrimary;
        // Then oldest first (most overdue)
        return new Date(a.date).getTime() - new Date(b.date).getTime();
      })
      .slice(0, 5);

    const topDomain  = stats.byDomain?.[0]?.domain ?? primaryDomain;
    const topService = stats.topService ?? topDomain;

    // Generate AI headline — uses llama-3.3-70b via Portkey
    const headline = await generateBriefHeadline(
      { name, primaryDomain, theme: "dark", fontSize: 15 },
      entries.filter(e => e.status !== "Done").length,  // total not-done
      topDomain,
      topService,
      stats.thisWeek,
    );

    return NextResponse.json({ success: true, headline, items: actionable });

  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Brief generation failed.";
    console.error("[/api/brief]", message);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
