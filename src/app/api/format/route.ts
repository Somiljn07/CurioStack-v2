import { NextRequest, NextResponse } from "next/server";
import Portkey from "portkey-ai";

const portkey = new Portkey({
  apiKey:     process.env.PORTKEY_API_KEY!,
  virtualKey: process.env.PORTKEY_VIRTUAL_KEY!,
});

export async function POST(req: NextRequest) {
  try {
    const { content, source } = await req.json() as { content: string; source?: string };

    if (!content?.trim()) {
      return NextResponse.json({ success: false, error: "No content provided." }, { status: 400 });
    }

    const sourceHint = source ? ` The content is from ${source}.` : "";

    const prompt = `You are a content formatter. Your job is to take raw pasted text and reformat it for clean reading.${sourceHint}

Rules:
- Fix run-on sentences and poor spacing
- Break into short, readable paragraphs (3-5 sentences max each)
- Use bullet points only if the original has clear list items
- Preserve ALL original meaning and facts — do not add, remove, or change any information
- Remove social media noise (like counts, share buttons text, timestamps embedded in text)
- Fix broken formatting from copy-paste (words run together, missing spaces)
- Keep the original voice and tone
- Do not add headers unless they clearly existed in the original
- Return only the formatted text — no preamble, no "Here is the formatted version:"

Content to format:
${content}`;

    const res = await portkey.chat.completions.create(
      {
        messages:    [{ role: "user", content: prompt }],
        model:       "llama-3.3-70b-versatile",
        max_tokens:  2000,
        temperature: 0,
      },
      {
        metadata: { task: "format-content", app: "curiostack" },
        cache:    { mode: "simple" } as { mode: "simple" | "semantic" },
        retry:    { attempts: 2, on_status_codes: [429, 500, 502, 503] },
      }
    );

    const formatted = res.choices[0]?.message?.content?.trim();
    if (!formatted) throw new Error("AI returned empty response.");

    return NextResponse.json({ success: true, formatted });

  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Formatting failed.";
    console.error("[/api/format]", message);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
