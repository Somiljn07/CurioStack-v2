// ─── Domains (broad topic grouping) ──────────────────────────────────────────
export type Domain =
  | "AWS" | "Databricks" | "Kubernetes" | "Azure"
  | "AI/ML" | "DevOps" | "Architecture" | "Personal" | "Other";

export const DOMAINS: Domain[] = [
  "AWS", "Databricks", "Kubernetes", "Azure",
  "AI/ML", "DevOps", "Architecture", "Personal", "Other",
];

// ─── Content type ─────────────────────────────────────────────────────────────
export type ContentType = "Link" | "Image" | "Paste Content" | "Video" | "Other";
export const CONTENT_TYPES: ContentType[] = ["Link", "Paste Content", "Image", "Video", "Other"];

// ─── Update type (auto-extracted by AI) ───────────────────────────────────────
export type UpdateType =
  | "New Feature" | "Deprecation" | "Breaking Change"
  | "Best Practice" | "Tutorial" | "Architecture"
  | "Opinion" | "Announcement" | "Research" | "Other";

export const UPDATE_TYPES: UpdateType[] = [
  "New Feature", "Deprecation", "Breaking Change",
  "Best Practice", "Tutorial", "Architecture",
  "Opinion", "Announcement", "Research", "Other",
];

// ─── Status ───────────────────────────────────────────────────────────────────
export type EntryStatus = "Unread" | "Reading" | "Done" | "To Action" | "Watching";
export const STATUSES: EntryStatus[] = ["Unread", "Reading", "Done", "To Action", "Watching"];

// ─── Paste content source tag
export type PasteSource = "LinkedIn" | "Twitter/X" | "Newsletter" | "Blog" | "Other";
export const PASTE_SOURCES: PasteSource[] = ["LinkedIn", "Twitter/X", "Newsletter", "Blog", "Other"];

// ─── Image label types ────────────────────────────────────────────────────────
export type ImageLabel =
  | "Architecture Diagram" | "Mind Map" | "Flow Chart"
  | "Infographic" | "Screenshot" | "Other";
export const IMAGE_LABELS: ImageLabel[] = [
  "Architecture Diagram", "Mind Map", "Flow Chart",
  "Infographic", "Screenshot", "Other",
];

// ─── Core entry ───────────────────────────────────────────────────────────────
export interface Entry {
  id:           string;
  title:        string;
  url:          string;          // empty string for paste/image entries
  domain:       Domain;          // replaces "category"
  service:      string;          // auto-extracted: "CloudWatch", "EKS", "Unity Catalog"
  updateType:   UpdateType;      // auto-extracted
  oneLine:      string;          // AI 1-sentence description
  notes:        string;          // your notes — editable anytime
  relatedLink:  string;          // doc link you add manually
  contentType:  ContentType;
  status:       EntryStatus;
  date:         string;          // ISO YYYY-MM-DD
  notionId?:    string;
  hasPage?:     boolean;         // true once you create a Notion deep dive page
  imageKey?:    string;          // S3 key for uploaded images
  imageLabel?:  ImageLabel;      // your label for image type
  pastedContent?: string;        // raw text for paste mode
  pasteSource?:   PasteSource;    // where paste content came from
  readTime?:    number;          // estimated minutes (articles only)
}

// ─── Save request ─────────────────────────────────────────────────────────────
export interface SaveRequest {
  url:            string;
  domain:         Domain;
  notes:          string;
  contentType:    ContentType;
  pastedContent?: string;
  imageKey?:      string;
  imageLabel?:    ImageLabel;
  title?:         string;        // override for image/paste entries
  relatedLink?:   string;
}

export interface SaveResponse {
  success:       boolean;
  entry?:        Entry;
  error?:        string;
  notionFailed?: boolean;
}

// ─── API responses ────────────────────────────────────────────────────────────
export interface EntriesResponse {
  success:  boolean;
  entries?: Entry[];
  error?:   string;
}

export interface CreateNotionPageResponse {
  success:  boolean;
  pageUrl?: string;
  error?:   string;
}

export interface UpdateStatusResponse {
  success: boolean;
  error?:  string;
}

export interface UploadUrlResponse {
  success:      boolean;
  uploadUrl?:   string;   // presigned S3 PUT URL
  key?:         string;   // S3 key to save with the entry
  error?:       string;
}

export interface BriefResponse {
  success:   boolean;
  headline?: string;   // "Hey Somil, you have 8 things waiting..."
  items?:    Entry[];  // prioritised unread items (max 5)
  error?:    string;
}

// ─── Insights computed data ───────────────────────────────────────────────────
export interface ServiceStat {
  service:      string;
  domain:       Domain;
  total:        number;
  unread:       number;
  thisMonth:    number;
  updateTypes:  Record<string, number>;  // { "New Feature": 3, "Deprecation": 1 }
  entries:      Entry[];
}

export interface DomainStat {
  domain:    Domain;
  total:     number;
  unread:    number;
  services:  ServiceStat[];
}

export interface TimelinePoint {
  date:   string;   // YYYY-MM-DD
  saved:  number;
  read:   number;
}

export interface KBStats {
  total:        number;
  unread:       number;
  thisWeek:     number;
  thisMonth:    number;
  readRate:     number;   // 0-100
  byDomain:     DomainStat[];
  timeline:     TimelinePoint[];   // last 90 days
  topService:   string | null;
  activeTopics: number;   // distinct services with saves this month
}

// ─── Library filter state
export interface LibraryFilters {
  domains:     string[];
  updateTypes: string[];
  statuses:    string[];
  timeRange:   "today" | "week" | "month" | "3months" | "all";
}

export const EMPTY_FILTERS: LibraryFilters = {
  domains: [], updateTypes: [], statuses: [], timeRange: "all",
};

// ─── User profile ─────────────────────────────────────────────────────────────
export interface UserProfile {
  name:         string;
  primaryDomain: Domain;
  theme:        "dark" | "light" | "system";
  fontSize:     number;
}

export const DEFAULT_PROFILE: UserProfile = {
  name:          "Friend",
  primaryDomain: "AWS",
  theme:         "dark",
  fontSize:      15,
};
