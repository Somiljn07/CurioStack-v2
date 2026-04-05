import Portkey from "portkey-ai";
import type { Domain, UpdateType, Entry, UserProfile } from "@/types";

const portkey = new Portkey({
  apiKey:     process.env.PORTKEY_API_KEY!,
  virtualKey: process.env.PORTKEY_VIRTUAL_KEY!,
});

// ─── Portkey config helpers ───────────────────────────────────────────────────
function baseConfig(tag: string, domain?: string) {
  return {
    metadata: {
      task:        tag,
      domain:      domain ?? "unknown",
      app:         "curiostack",
      environment: "personal",
    },
    cache: { mode: "simple" } as { mode: "simple" | "semantic" },
    retry: { attempts: 3, on_status_codes: [429, 500, 502, 503, 504] },
  };
}

// ─── Task 1: Fast extraction ──────────────────────────────────────────────────
// Model: llama-3.1-8b-instant (faster, still free, perfect for structured extraction)
// Used for: every save — extract service, update type, 1-line description

export interface ExtractionResult {
  service:    string;     // "CloudWatch", "EKS", "Unity Catalog", "General"
  updateType: UpdateType;
  oneLine:    string;     // 1 sentence, max 20 words
}

export async function extractTags(
  title:   string,
  url:     string,
  domain:  Domain,
  notes?:  string,
  content?: string,  // first 500 chars of article body if available
): Promise<ExtractionResult> {
  const prompt = `Extract structured tags from this article. Return ONLY valid JSON, no markdown.

Title: ${title}
URL: ${url}
Domain: ${domain}
${notes ? `User notes: ${notes}` : ""}
${content ? `Content preview: ${content.slice(0, 500)}` : ""}

Return exactly this JSON:
{
  "service": "specific service or tool name (e.g. CloudWatch, EKS, Unity Catalog, Helm). If unclear write the main topic.",
  "updateType": "one of: New Feature | Deprecation | Breaking Change | Best Practice | Tutorial | Architecture | Opinion | Announcement | Research | Other",
  "oneLine": "one sentence, max 20 words, what this article is about"
}`;

  try {
    const res = await portkey.chat.completions.create(
      {
        messages:    [{ role: "user", content: prompt }],
        model:       "llama-3.1-8b-instant",  // fast + free for simple extraction
        max_tokens:  150,
        temperature: 0,
      },
      baseConfig("extract-tags", domain)
    );

    const raw   = res.choices[0]?.message?.content ?? "";
    const clean = raw.replace(/```json\s*/i, "").replace(/```/g, "").trim();
    const parsed = JSON.parse(clean) as ExtractionResult;

    return {
      service:    parsed.service    || domain,
      updateType: parsed.updateType || "Other",
      oneLine:    parsed.oneLine    || title,
    };
  } catch {
    // Fallback — extraction failed, use safe defaults
    return { service: domain, updateType: "Other", oneLine: title };
  }
}

// ─── Task 2: On-demand full summary ──────────────────────────────────────────
// Model: llama-3.3-70b-versatile (higher quality for when user explicitly requests)
// Used for: "Generate summary" button only

const DOMAIN_LENS: Record<Domain, string> = {
  AWS:          "Focus on: service availability, pricing changes, API changes, deprecation timelines, IAM implications, migration steps.",
  Databricks:   "Focus on: breaking API changes, Delta Lake/Unity Catalog implications, Spark compatibility, Runtime changes, migration effort.",
  Kubernetes:   "Focus on: version compatibility, deprecated APIs, RBAC changes, resource quota impacts, Helm chart changes, upgrade considerations.",
  Azure:        "Focus on: service tier changes, Azure AD/Entra ID implications, pricing changes, region availability, SDK impacts.",
  "AI/ML":      "Focus on: model performance, API compatibility, inference cost, fine-tuning impacts, framework requirements, deployment considerations.",
  DevOps:       "Focus on: CI/CD pipeline impacts, toolchain compatibility, config changes, security patches, performance implications.",
  Architecture: "Focus on: design patterns, trade-offs, scalability implications, technology choices, implementation considerations.",
  Personal:     "Focus on: key takeaways, actionable insights, main concepts, practical applications.",
  Other:        "Focus on: the core change, who is affected, what action is required, any timelines mentioned.",
};

export interface SummaryResult {
  summary:  string;
}

export async function generateSummary(
  title:   string,
  url:     string,
  body:    string,
  domain:  Domain,
  notes?:  string,
): Promise<SummaryResult> {
  const lens = DOMAIN_LENS[domain];

  const prompt = `You are a senior ${domain} engineer summarising a technical article for your knowledge base.

SOURCE: "${title}" — ${url}
${lens}

IMPORTANT: Only summarise what is explicitly in this article. Do not infer or hallucinate.

Article:
${body}
${notes ? `\nYour notes: ${notes}` : ""}

Return ONLY this JSON, no markdown:
{
  "summary": "**What Changed**\\n[2-3 sentences]\\n\\n**Why It Matters**\\n[2 sentences]\\n\\n**Key Points**\\n- [fact 1]\\n- [fact 2]\\n- [fact 3]\\n\\n**Action Required**\\n[1-2 sentences]"
}

Rules: under 280 words, facts only, no preamble.`;

  const res = await portkey.chat.completions.create(
    {
      messages:    [{ role: "user", content: prompt }],
      model:       "llama-3.3-70b-versatile",
      max_tokens:  1000,
      temperature: 0,
    },
    baseConfig("full-summary", domain)
  );

  const raw   = res.choices[0]?.message?.content ?? "";
  const clean = raw.replace(/```json\s*/i, "").replace(/```/g, "").trim();

  try {
    const parsed = JSON.parse(clean) as SummaryResult;
    return { summary: parsed.summary || raw };
  } catch {
    return { summary: raw };
  }
}

// ─── Task 3: Brief headline generation ───────────────────────────────────────
// Model: llama-3.3-70b-versatile (natural language, warm, personal)
// Used for: Insights Brief section — generates "Hey Somil" message

export async function generateBriefHeadline(
  profile:     UserProfile,
  unreadCount: number,
  topDomain:   string,
  topService:  string | null,
  recentSaves: number,   // last 7 days
): Promise<string> {
  const prompt = `Write a short, warm, personal greeting for ${profile.name}'s knowledge dashboard.

Data about their library:
- Unread articles: ${unreadCount}
- Most active domain: ${topDomain}
- Most saved service recently: ${topService ?? topDomain}
- Articles saved this week: ${recentSaves}

Write 1-2 sentences max. Be encouraging, personal, specific to their data.
Examples of good tone:
- "You've been building quite a stack, Somil — 8 new EKS updates are waiting."
- "Good time to explore CloudWatch — 5 updates saved, none read yet."

Return only the sentences, no JSON, no quotes.`;

  try {
    const res = await portkey.chat.completions.create(
      {
        messages:    [{ role: "user", content: prompt }],
        model:       "llama-3.3-70b-versatile",
        max_tokens:  80,
        temperature: 0.3,   // slight warmth for natural language
      },
      { ...baseConfig("brief-headline"), cache: { mode: "simple" } as { mode: "simple" | "semantic" } }
    );
    return res.choices[0]?.message?.content?.trim() ?? `You have ${unreadCount} articles waiting, ${profile.name}.`;
  } catch {
    return `You have ${unreadCount} articles waiting, ${profile.name}.`;
  }
}
