# CurioStack v2.0

**Your curiosity, curated. Your knowledge, stacked.**

CurioStack is a personal knowledge intelligence system for engineers and curious minds. Save anything — articles, pasted content, images, LinkedIn posts — and build a searchable, intelligently organised knowledge base. The Insights section tells you what to explore next.

> *Knowledge that compounds, one article at a time.*

---

## What's new in v2.0

- **Save anything** — URLs, pasted content (for paywalled articles), images with your labels, LinkedIn posts
- **Smarter tagging** — AI automatically extracts service name, update type, and 1-line description
- **Insights section** — Today's Brief, Knowledge Map, Timeline, Gallery
- **Image uploads** — stored in your own S3 bucket with presigned URLs
- **Edit entries anytime** — add notes and related doc links later
- **On-demand summary** — full AI summary only when you want it
- **Multi-domain support** — AWS, Databricks, Kubernetes, Azure, AI/ML, DevOps, Architecture, Personal, anything

---

## Tech Stack

| Layer | Technology | Cost |
|-------|------------|------|
| Framework | Next.js (App Router) | Free |
| Language | TypeScript | Free |
| AI Gateway | Portkey | Free tier |
| AI Model (extraction) | Groq — Llama 3.1 8B Instant | Free |
| AI Model (summaries) | Groq — Llama 3.3 70B Versatile | Free |
| Article Scraping | Axios + Cheerio + Jina Reader | Free |
| Knowledge Base | Notion API | Free |
| Image Storage | AWS S3 + Presigned URLs | ~$0/month personal use |
| Hosting | Vercel | Free |

**Typical monthly cost: ~$0**

---

## Quick Start

### 1. Clone and install

```bash
git clone https://github.com/yourusername/curiostack
cd curiostack
npm install
```

### 2. Set up environment variables

```bash
cp .env.example .env.local
```

Fill in `.env.local`:

```
PORTKEY_API_KEY=        # app.portkey.ai → API Keys
PORTKEY_VIRTUAL_KEY=groq
GROQ_API_KEY=           # console.groq.com → API Keys
NOTION_TOKEN=           # notion.so/profile/integrations
NOTION_DATABASE_ID=     # from your Notion database URL
AWS_ACCESS_KEY_ID=      # IAM user with S3 PutObject permission
AWS_SECRET_ACCESS_KEY=
AWS_REGION=ap-south-1
S3_BUCKET_NAME=         # your S3 bucket name
NEXT_PUBLIC_S3_BUCKET=  # same bucket name (for frontend image display)
NEXT_PUBLIC_AWS_REGION=ap-south-1
```

### 3. Set up Notion database

Add these columns to your Notion database:

| Column | Type | Options |
|--------|------|---------|
| Name | Title (default) | — |
| URL | URL | — |
| Domain | Select | AWS, Databricks, Kubernetes, Azure, AI/ML, DevOps, Architecture, Personal, Other |
| Service | Text | — |
| Update Type | Select | New Feature, Deprecation, Breaking Change, Best Practice, Tutorial, Architecture, Opinion, Announcement, Research, Other |
| One Line | Text | — |
| Status | Select | Unread, Reading, Done, To Action, Watching |
| Date Saved | Date | — |
| Your Notes | Text | — |
| Related Link | URL | — |
| Content Type | Select | Article, Image, Paste, LinkedIn, Video, Other |
| Image Label | Select | Architecture Diagram, Mind Map, Flow Chart, Infographic, Screenshot, Other |
| Has Page | Checkbox | — |

Open your database → `···` → Open pages in → **Full page** (for better reading experience)

### 4. Set up AWS S3

```bash
# 1. Create an S3 bucket in your AWS account
# 2. Create an IAM user with this policy:
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Action": ["s3:PutObject", "s3:GetObject"],
    "Resource": "arn:aws:s3:::YOUR-BUCKET-NAME/*"
  }]
}
# 3. Add a bucket CORS policy:
[{
  "AllowedHeaders": ["*"],
  "AllowedMethods": ["PUT", "GET"],
  "AllowedOrigins": ["http://localhost:3000", "https://your-app.vercel.app"],
  "ExposeHeaders": []
}]
# 4. Copy the IAM user's access key to .env.local
```

### 5. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## Bookmarklet Setup

Go to `localhost:3000/bookmarklet` → enter your app URL → copy the generated code → add as a browser bookmark. Click it on any article page to save instantly.

---

## Deploy to Vercel

1. Push to GitHub
2. Import at [vercel.com](https://vercel.com)
3. Add all environment variables in Vercel → Settings → Environment Variables
4. Deploy

---

## Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── summarize/route.ts     ← save entry + AI extraction
│   │   ├── summary/route.ts       ← on-demand full summary
│   │   ├── brief/route.ts         ← Insights brief generation
│   │   ├── entries/route.ts       ← fetch all from Notion
│   │   ├── upload/route.ts        ← S3 presigned URL generation
│   │   └── notion/
│   │       ├── create-page/       ← create Notion deep dive page
│   │       ├── update-status/     ← update entry status
│   │       └── update-notes/      ← edit notes + related link
│   ├── bookmarklet/page.tsx       ← bookmarklet setup
│   ├── bookmarklet-save/page.tsx  ← bookmarklet popup
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx                   ← main app
├── components/
│   ├── insights/
│   │   ├── InsightsBrief.tsx      ← today's reading list
│   │   ├── InsightsMap.tsx        ← knowledge map by domain/service
│   │   ├── InsightsTimeline.tsx   ← activity charts
│   │   └── InsightsGallery.tsx    ← image & diagram library
│   ├── InsightsView.tsx           ← insights section container
│   ├── SaveView.tsx               ← save form (URL/paste/image)
│   ├── LibraryView.tsx            ← full knowledge base
│   ├── EntryRow.tsx               ← expandable entry
│   ├── StatsBar.tsx               ← quick stats
│   ├── BrandIntro.tsx             ← first-visit philosophy card
│   ├── SetupGuide.tsx             ← Notion setup sidebar
│   └── ...
├── lib/
│   ├── ai.ts                      ← Portkey + Groq (extraction + summary + brief)
│   ├── notion.ts                  ← Notion CRUD + computeStats
│   ├── scraper.ts                 ← Cheerio + Jina fallback
│   └── urlHistory.ts              ← duplicate detection
└── types/index.ts                 ← all TypeScript types
```

---

## Portkey Observability

Every AI call is tagged with metadata visible in `app.portkey.ai`:
- `task`: extract-tags | full-summary | brief-headline
- `domain`: AWS | Databricks | etc.
- `app`: curiostack

This lets you see cost breakdown by task type, identify which domains generate the most AI calls, and monitor latency.

---

Built for engineers who are curious, who like to read, and who want their knowledge to compound — not expire.
