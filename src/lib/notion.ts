import { Client } from "@notionhq/client";
import type { Entry, Domain, EntryStatus, KBStats, DomainStat, ServiceStat, TimelinePoint } from "@/types";

const notion = new Client({ auth: process.env.NOTION_TOKEN });
const DB_ID  = process.env.NOTION_DATABASE_ID!;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Props = Record<string, any>;

// ─── Save entry to Notion DB ──────────────────────────────────────────────────
export async function saveToNotion(entry: Omit<Entry, "id" | "notionId" | "hasPage">): Promise<string> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const properties: Props = {
    Name:           { title: [{ text: { content: entry.title || "Untitled" } }] },
    URL:            { url: entry.url || null },
    Domain:         { select: { name: entry.domain } },
    Status:         { select: { name: entry.status || "Unread" } },
    "Date Saved":   { date: { start: entry.date } },
    "Your Notes":   { rich_text: entry.notes ? [{ text: { content: entry.notes.slice(0, 1900) } }] : [] },
    "Content Type": { select: { name: entry.contentType || "Article" } },
  };

  // Optional properties — only set if value exists
  if (entry.service)     properties["Service"]      = { rich_text: [{ text: { content: entry.service } }] };
  if (entry.updateType)  properties["Update Type"]  = { select: { name: entry.updateType } };
  if (entry.oneLine)     properties["One Line"]     = { rich_text: [{ text: { content: entry.oneLine.slice(0, 1900) } }] };
  if (entry.relatedLink) properties["Related Link"] = { url: entry.relatedLink };
  if (entry.imageLabel)  properties["Image Label"]  = { select: { name: entry.imageLabel } };

  const page = await notion.pages.create({
    parent: { database_id: DB_ID },
    properties,
  });

  return page.id;
}

// ─── Create rich Notion deep dive page (appends to existing row) ──────────────
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function summaryToBlocks(text: string): any[] {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const blocks: any[] = [];
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith("**") && line.endsWith("**")) {
      blocks.push({ object: "block", type: "heading_2", heading_2: { rich_text: [{ type: "text", text: { content: line.replace(/\*\*/g, "") } }] } });
    } else if (line.startsWith("- ") || line.startsWith("• ")) {
      blocks.push({ object: "block", type: "bulleted_list_item", bulleted_list_item: { rich_text: [{ type: "text", text: { content: line.slice(2) } }] } });
    } else {
      blocks.push({ object: "block", type: "paragraph", paragraph: { rich_text: [{ type: "text", text: { content: line } }] } });
    }
  }
  return blocks;
}

export async function createNotionPage(entry: Entry): Promise<string> {
  if (!entry.notionId) throw new Error("Entry has no Notion DB row.");

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const children: any[] = [
    {
      object: "block", type: "callout",
      callout: {
        icon: { type: "emoji", emoji: "🔗" },
        rich_text: [{ type: "text", text: { content: `${entry.url || "No URL"}\n${entry.domain}${entry.service ? " · " + entry.service : ""}${entry.updateType ? " · " + entry.updateType : ""}\n${entry.date}` } }],
      },
    },
    { object: "block", type: "divider", divider: {} },
  ];

  // Add one-line description if exists
  if (entry.oneLine) {
    children.push({
      object: "block", type: "callout",
      callout: {
        icon: { type: "emoji", emoji: "💡" },
        rich_text: [{ type: "text", text: { content: entry.oneLine } }],
      },
    });
  }

  // Add related link if exists
  if (entry.relatedLink) {
    children.push({
      object: "block", type: "paragraph",
      paragraph: { rich_text: [
        { type: "text", text: { content: "📎 Related docs: " } },
        { type: "text", text: { content: entry.relatedLink, link: { url: entry.relatedLink } }, annotations: { color: "blue" } },
      ]},
    });
  }

  // Notes section
  children.push({ object: "block", type: "divider", divider: {} });
  children.push({
    object: "block", type: "heading_2",
    heading_2: { rich_text: [{ type: "text", text: { content: "Your Notes" } }] },
  });
  children.push({
    object: "block", type: "paragraph",
    paragraph: { rich_text: [{ type: "text", text: {
      content: entry.notes || "Add your notes here...",
    }, annotations: entry.notes ? {} : { italic: true, color: "gray" } }] },
  });

  // Study template
  children.push({ object: "block", type: "divider", divider: {} });
  for (const section of ["Study Notes", "Questions to Answer", "Action Items"]) {
    children.push({
      object: "block", type: "heading_3",
      heading_3: { rich_text: [{ type: "text", text: { content: section } }] },
    });
    children.push({
      object: "block", type: "paragraph",
      paragraph: { rich_text: [{ type: "text", text: { content: "..." }, annotations: { italic: true, color: "gray" } }] },
    });
  }

  await notion.blocks.children.append({ block_id: entry.notionId, children });

  // Mark Has Page = true
  await notion.pages.update({
    page_id: entry.notionId,
    properties: { "Has Page": { checkbox: true } },
  });

  return `https://notion.so/${entry.notionId.replace(/-/g, "")}`;
}

// ─── Update status ────────────────────────────────────────────────────────────
export async function updateNotionStatus(notionId: string, status: EntryStatus): Promise<void> {
  await notion.pages.update({
    page_id: notionId,
    properties: { Status: { select: { name: status } } } as Props,
  });
}

// ─── Update notes ─────────────────────────────────────────────────────────────
export async function updateNotionNotes(notionId: string, notes: string, relatedLink?: string): Promise<void> {
  const properties: Props = {
    "Your Notes": { rich_text: notes ? [{ text: { content: notes.slice(0, 1900) } }] : [] },
  };
  if (relatedLink !== undefined) {
    properties["Related Link"] = relatedLink ? { url: relatedLink } : { url: null };
  }
  await notion.pages.update({ page_id: notionId, properties });
}

// ─── Fetch all entries ────────────────────────────────────────────────────────
export async function fetchFromNotion(): Promise<Entry[]> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const allPages: any[] = [];
  let cursor: string | undefined;
  do {
    const response = await notion.databases.query({
      database_id: DB_ID,
      sorts: [{ property: "Date Saved", direction: "descending" }],
      page_size: 100,
      ...(cursor ? { start_cursor: cursor } : {}),
    });
    allPages.push(...response.results);
    cursor = response.has_more ? (response.next_cursor ?? undefined) : undefined;
  } while (cursor);

  return allPages
    .filter((p): p is typeof p & { properties: Props } => "properties" in p)
    .map((page) => {
      const p = page.properties as Props;
      const g = (key: string, type: string) => p[key]?.type === type ? p[key] : null;

      return {
        id:          page.id,
        notionId:    page.id,
        title:       g("Name", "title")?.title[0]?.plain_text ?? "",
        url:         g("URL", "url")?.url ?? "",
        domain:      (g("Domain", "select")?.select?.name ?? "Other") as Domain,
        service:     g("Service", "rich_text")?.rich_text[0]?.plain_text ?? "",
        updateType:  (g("Update Type", "select")?.select?.name ?? "Other"),
        oneLine:     g("One Line", "rich_text")?.rich_text[0]?.plain_text ?? "",
        notes:       g("Your Notes", "rich_text")?.rich_text[0]?.plain_text ?? "",
        relatedLink: g("Related Link", "url")?.url ?? "",
        contentType: (g("Content Type", "select")?.select?.name ?? "Article"),
        status:      (g("Status", "select")?.select?.name ?? "Unread") as EntryStatus,
        date:        g("Date Saved", "date")?.date?.start ?? "",
        hasPage:     g("Has Page", "checkbox")?.checkbox ?? false,
        imageLabel:  g("Image Label", "select")?.select?.name,
        summary:     "",  // not stored in Notion — generated on demand
      } satisfies Entry;
    });
}

// ─── Compute stats for Insights ───────────────────────────────────────────────
export function computeStats(entries: Entry[]): KBStats {
  const now       = new Date();
  const weekAgo   = new Date(now); weekAgo.setDate(now.getDate() - 7);
  const monthAgo  = new Date(now); monthAgo.setDate(now.getDate() - 30);

  const unread    = entries.filter(e => e.status === "Unread" || e.status === "Reading").length;
  const thisWeek  = entries.filter(e => e.date && new Date(e.date) >= weekAgo).length;
  const thisMonth = entries.filter(e => e.date && new Date(e.date) >= monthAgo).length;
  const doneCount = entries.filter(e => e.status === "Done").length;
  const readRate  = entries.length > 0 ? Math.round((doneCount / entries.length) * 100) : 0;

  // Group by domain → service
  const domainMap: Record<string, Entry[]> = {};
  for (const e of entries) {
    if (!domainMap[e.domain]) domainMap[e.domain] = [];
    domainMap[e.domain].push(e);
  }

  const byDomain: DomainStat[] = Object.entries(domainMap).map(([domain, domEntries]) => {
    const serviceMap: Record<string, Entry[]> = {};
    for (const e of domEntries) {
      const svc = e.service || domain;
      if (!serviceMap[svc]) serviceMap[svc] = [];
      serviceMap[svc].push(e);
    }

    const services: ServiceStat[] = Object.entries(serviceMap).map(([service, svcEntries]) => {
      const updateTypes: Record<string, number> = {};
      for (const e of svcEntries) {
        updateTypes[e.updateType] = (updateTypes[e.updateType] ?? 0) + 1;
      }
      return {
        service, domain: domain as Domain,
        total:     svcEntries.length,
        unread:    svcEntries.filter(e => e.status === "Unread" || e.status === "Reading").length,
        thisMonth: svcEntries.filter(e => e.date && new Date(e.date) >= monthAgo).length,
        updateTypes,
        entries:   svcEntries,
      };
    }).sort((a, b) => b.total - a.total);

    return {
      domain:  domain as Domain,
      total:   domEntries.length,
      unread:  domEntries.filter(e => e.status === "Unread" || e.status === "Reading").length,
      services,
    };
  }).sort((a, b) => b.total - a.total);

  // Timeline — last 90 days
  const timeline: TimelinePoint[] = [];
  for (let i = 89; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const dateStr = d.toISOString().split("T")[0];
    timeline.push({
      date:  dateStr,
      saved: entries.filter(e => e.date === dateStr).length,
      read:  entries.filter(e => e.date === dateStr && (e.status === "Done" || e.status === "To Action")).length,
    });
  }

  const topService = byDomain[0]?.services[0]?.service ?? null;
  const activeTopics = new Set(entries.filter(e => e.date && new Date(e.date) >= monthAgo).map(e => e.service)).size;

  return { total: entries.length, unread, thisWeek, thisMonth, readRate, byDomain, timeline, topService, activeTopics };
}
