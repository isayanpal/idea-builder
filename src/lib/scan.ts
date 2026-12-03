import type { FileType } from "./types";

export interface ScanResult {
  /** Suggested idea title taken from the file itself. */
  title: string | null;
  tags: string[];
  warnings: string[];
}

const MD_FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;

export function splitFrontmatter(md: string): { meta: Record<string, string>; body: string } {
  const match = MD_FRONTMATTER.exec(md);
  if (!match) return { meta: {}, body: md };
  const meta: Record<string, string> = {};
  for (const line of match[1].split(/\r?\n/)) {
    const idx = line.indexOf(":");
    if (idx > 0) meta[line.slice(0, idx).trim().toLowerCase()] = line.slice(idx + 1).trim();
  }
  return { meta, body: md.slice(match[0].length) };
}

function parseTags(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .replace(/^\[|\]$/g, "")
    .split(",")
    .map((t) => t.trim().replace(/^["']|["']$/g, ""))
    .filter(Boolean)
    .slice(0, 20);
}

function scanHtml(html: string): ScanResult {
  const warnings: string[] = [];

  const external = new Set<string>();
  for (const m of html.matchAll(/<script[^>]+src\s*=\s*["'](https?:[^"']+)["']/gi)) external.add(m[1]);
  for (const m of html.matchAll(/<link[^>]+href\s*=\s*["'](https?:[^"']+)["']/gi)) external.add(m[1]);
  for (const m of html.matchAll(/@import\s+(?:url\()?["']?(https?:[^"')\s;]+)/gi)) external.add(m[1]);
  if (external.size > 0) {
    const hosts = [...new Set([...external].map((u) => new URL(u).host))];
    warnings.push(
      `Loads ${external.size} external file${external.size > 1 ? "s" : ""} from ${hosts.join(", ")}. It will break offline or if that host goes away.`,
    );
  }

  if (/window\.claude|window\.storage|\bwindow\.ai\b|anthropic\.com\/v1/i.test(html)) {
    warnings.push("Uses a Claude runtime API. That part will not work outside Claude.");
  }

  const title =
    /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1]?.trim() ||
    /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html)?.[1]?.replace(/<[^>]+>/g, "").trim() ||
    null;

  return { title: title ? decodeEntities(title) : null, tags: [], warnings };
}

function scanMarkdown(md: string): ScanResult {
  const { meta, body } = splitFrontmatter(md);
  const title = meta.title?.replace(/^["']|["']$/g, "") || /^#\s+(.+)$/m.exec(body)?.[1]?.trim() || null;
  const warnings: string[] = [];
  if (/!\[[^\]]*\]\((?!https?:)[^)]+\)/.test(body)) {
    warnings.push("Has images with local paths. They will not show because only the .md file is stored.");
  }
  return { title, tags: parseTags(meta.tags), warnings };
}

function decodeEntities(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

export function scanContent(type: FileType, content: string): ScanResult {
  return type === "html" ? scanHtml(content) : scanMarkdown(content);
}

export function typeFromFileName(name: string): FileType | null {
  const lower = name.toLowerCase();
  if (lower.endsWith(".html") || lower.endsWith(".htm")) return "html";
  if (lower.endsWith(".md") || lower.endsWith(".markdown")) return "md";
  return null;
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

export function formatDate(ms: number): string {
  return new Date(ms).toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
