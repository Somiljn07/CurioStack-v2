import axios from "axios";
import * as cheerio from "cheerio";

export interface ArticleData {
  title:       string;
  body:        string;
  fetchMethod: "cheerio" | "jina"; // for Portkey metadata observability
}

const REMOVE_SELECTORS = [
  "script", "style", "nav", "footer", "header",
  "aside", ".sidebar", ".nav", ".menu", ".ad",
  ".advertisement", ".cookie", ".popup", ".modal",
  "[class*='sidebar']", "[class*='banner']", "[id*='sidebar']",
  "[class*='social']", "[class*='share']", "[class*='related']",
  "[class*='newsletter']", "[class*='subscribe']",
];

const CONTENT_SELECTORS = [
  "article",
  "[class*='post-content']",
  "[class*='entry-content']",
  "[class*='article-body']",
  "[class*='blog-content']",
  "[class*='main-content']",
  "main",
  ".content",
  "#content",
  "body",
];

// Social media platform names that bleed into AWS/cloud site titles
const TITLE_NOISE = /\s*([-|·•]\s*)?(facebook|linkedin|instagram|twitter|twitch|youtube|podcast|rss|tiktok)(\s*[-|·•])?/gi;
// Common site name suffixes after a separator
const TITLE_SUFFIX = /\s*[-|]\s*(aws|amazon|databricks|microsoft azure|azure|kubernetes|k8s|medium|devops)[^-|]*$/i;

function cleanTitle(raw: string): string {
  return raw
    .replace(TITLE_NOISE, "")
    .replace(TITLE_SUFFIX, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function extractTitle($: ReturnType<typeof cheerio.load>): string {
  // Prefer og:title (clean, article-specific) → twitter:title → h1 → <title> (often dirty)
  const ogTitle      = $('meta[property="og:title"]').attr("content")?.trim();
  const twitterTitle = $('meta[name="twitter:title"]').attr("content")?.trim();
  const h1           = $("h1").first().text().trim();
  const pageTitle    = $("title").text().trim();
  const raw = ogTitle || twitterTitle || h1 || pageTitle || "Untitled Article";
  return cleanTitle(raw).slice(0, 200) || "Untitled Article";
}

async function fetchWithCheerio(url: string): Promise<ArticleData> {
  const response = await axios.get(url, {
    timeout: 12000,
    maxContentLength: 5 * 1024 * 1024,
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
        "(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      "Accept":
        "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      "Accept-Language": "en-US,en;q=0.9",
      "Accept-Encoding": "gzip, deflate, br",
    },
  });

  const html = response.data as string;
  const $    = cheerio.load(html);
  const title = extractTitle($);

  REMOVE_SELECTORS.forEach((sel) => {
    try { $(sel).remove(); } catch { /* ignore */ }
  });

  let body = "";
  for (const sel of CONTENT_SELECTORS) {
    const text = $(sel).first().text().replace(/\s+/g, " ").trim();
    if (text.length > 300) { body = text; break; }
  }

  return { title, body };
}

/**
 * Jina Reader API — handles JS-rendered pages, paywalled content,
 * and sites that block raw crawlers (AWS repost, Medium, etc.).
 * Free, no API key required.
 */
async function fetchWithJina(url: string): Promise<ArticleData> {
  const jinaUrl  = `https://r.jina.ai/${url}`;
  const response = await axios.get(jinaUrl, {
    timeout: 20000,
    headers: { "Accept": "text/plain", "X-Return-Format": "markdown" },
  });

  const markdown = response.data as string;

  const titleMatch = markdown.match(/^(?:Title:\s*)(.+)$/m);
  const h1Match    = markdown.match(/^#\s+(.+)$/m);
  const rawTitle   = titleMatch?.[1]?.trim() || h1Match?.[1]?.trim() || "";
  const title = cleanTitle(rawTitle).slice(0, 200) || "Untitled Article";

  const body = markdown
    .replace(/^Title:.*$/m, "")
    .replace(/^URL:.*$/m, "")
    .replace(/^Published.*$/m, "")
    .replace(/\s{3,}/g, "\n\n")
    .trim();

  return { title, body };
}

/**
 * Main export — tries Cheerio first, falls back to Jina if body < 500 chars
 * (JS-rendered or bot-blocked) or if Cheerio throws entirely.
 */
export async function fetchArticle(url: string): Promise<ArticleData> {
  let cheerioResult: ArticleData | null = null;

  try {
    cheerioResult = await fetchWithCheerio(url);
  } catch {
    cheerioResult = null;
  }

  if (cheerioResult && cheerioResult.body.length >= 500) {
    return {
      title:       cheerioResult.title,
      body:        cheerioResult.body.slice(0, 20000),
      fetchMethod: "cheerio",
    };
  }

  // Fallback: Jina Reader
  try {
    const jinaResult = await fetchWithJina(url);
    if (jinaResult.body.length < 100) {
      throw new Error("Jina could not extract meaningful content.");
    }
    return {
      title:       jinaResult.title,
      body:        jinaResult.body.slice(0, 20000),
      fetchMethod: "jina",
    };
  } catch {
    if (cheerioResult && cheerioResult.body.length > 0) {
      return {
        title:       cheerioResult.title,
        body:        cheerioResult.body.slice(0, 20000),
        fetchMethod: "cheerio",
      };
    }
    throw new Error(
      "Could not fetch this article. The site may block automated access — " +
      "try copying the key content into your Notes field instead."
    );
  }
}
