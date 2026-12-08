// Saves a text copy of each source, so an edit at the original site cannot
// change what an entry was written from, and so readers need not re-fetch.
//
//   bun scripts/archive.ts            fetch every source with no copy yet
//   bun scripts/archive.ts --list     print sources with no copy
//   bun scripts/archive.ts URL...     fetch these URLs again (replaces the copy)
//
// Primary and social sources keep the full text. Press keeps only a header
// with the fetch date and a hash of the text, because press text is
// copyrighted and the repo is public.
import { mkdirSync, existsSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { loadStories } from "./load.ts";
import type { Source } from "./schema.ts";
import { Politeness } from "./polite.ts";

const politeness = new Politeness();

export const ARCHIVE_DIR = join(import.meta.dir, "..", "data", "archive");

export function archiveName(url: string): string {
  const u = new URL(url);
  const words = `${u.hostname}${u.pathname}`
    .toLowerCase()
    .replace(/^www\./, "")
    .replace(/\.(pdf|html?)$/, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80)
    .replace(/-$/, "");
  const hash = createHash("sha1").update(url).digest("hex").slice(0, 6);
  return `${words}-${hash}.txt`;
}

export function archivePath(url: string): string {
  return join(ARCHIVE_DIR, archiveName(url));
}

async function run(cmd: string[]): Promise<{ ok: boolean; out: string }> {
  const proc = Bun.spawn(cmd, { stdout: "pipe", stderr: "pipe" });
  const out = await new Response(proc.stdout).text();
  const code = await proc.exited;
  return { ok: code === 0, out };
}

const bareHost = (url: string) => new URL(url).hostname.replace(/^www\./, "");

// A DOI redirects to the publisher, so the browser origin is the final host.
async function finalUrl(url: string): Promise<string> {
  if (bareHost(url) !== "doi.org") return url;
  const got = await run(["curl", "-sIL", "-o", "/dev/null", "-w", "%{url_effective}", "--max-time", "30", url]);
  return got.ok && got.out.startsWith("http") ? got.out : url;
}

function rawUrl(url: string): string {
  const m = /^https:\/\/github\.com\/([^/]+\/[^/]+)\/blob\/(.+)$/.exec(url);
  return m ? `https://raw.githubusercontent.com/${m[1]}/${m[2]}` : url;
}

async function fetchPdf(url: string): Promise<string | null> {
  url = rawUrl(url);
  const dir = `${process.env.TMPDIR ?? "/tmp"}/aiscience-archive`;
  mkdirSync(dir, { recursive: true });
  const file = `${dir}/${archiveName(url)}.pdf`;
  const got = await run(["curl", "-sfL", "--max-time", "120", "-o", file, url]);
  if (!got.ok) return null;
  const text = await run(["pdftotext", "-layout", file, "-"]);
  return text.ok && text.out.trim() ? text.out : null;
}

/** Raw GitHub files are plain text. Fetching them needs no browser tab. */
async function fetchRaw(url: string): Promise<string | null> {
  const got = await run(["curl", "-sfL", "--max-time", "60", url]);
  return got.ok && got.out.trim() ? got.out : null;
}

async function fetchPage(source: string): Promise<string | null> {
  if (bareHost(source) === "raw.githubusercontent.com") return fetchRaw(source);
  const url = await finalUrl(source);
  if (bareHost(source) === "doi.org") await run(["cap", "browser", "--host", "workspace", "act", "open", "about:blank", "--act"]);
  const open = await run(["cap", "browser", "--host", "workspace", "act", "open", url, "--act"]);
  if (!open.ok) return null;
  const read = await run(["cap", "browser", "--host", "workspace", "read"]);
  if (!read.ok) return null;
  // The browser tab is shared. A page from another origin means another
  // session moved it between open and read.
  const origin = /origin=(\S+)/.exec(read.out)?.[1];
  if (!origin) return null;
  // A site may redirect to another host, such as deepmind.google to
  // blog.google. The open reports where the tab landed, and the read must
  // match that landing page.
  const landed = /^→ \[\S+\] .* - (https?:\/\/\S+)/m.exec(open.out)?.[1] ?? url;
  // A DOI lands on a publisher host nobody can predict. The tab was blanked
  // before the open, so any real origin came from this open.
  const onTarget = bareHost(source) === "doi.org" ? origin.startsWith("http") : bareHost(origin) === bareHost(landed);
  if (!onTarget) return null;
  const body = read.out
    .split("\n")
    .filter((line) => !line.startsWith("--- AGENT_BROWSER_PAGE_CONTENT") && !line.startsWith("--- END_AGENT_BROWSER_PAGE_CONTENT"))
    .join("\n")
    .trim();
  return body.length > 200 ? body : null;
}

/** An arXiv abstract page holds only the abstract. The archive keeps the paper, so it fetches the PDF. */
function paperUrl(url: string): string {
  return url.replace(/^(https?:\/\/arxiv\.org)\/abs\//, "$1/pdf/");
}

function looksLikePdf(url: string): boolean {
  return /\.pdf($|\?)/i.test(url) || /arxiv\.org\/pdf\//.test(paperUrl(url));
}

async function archive(source: Source): Promise<boolean> {
  const pdf = looksLikePdf(source.url);
  const target = pdf ? rawUrl(paperUrl(source.url)) : source.url;
  const fetchOnce = () => (pdf ? fetchPdf(paperUrl(source.url)) : fetchPage(source.url));
  const text = await politeness.fetchPolitely(target, fetchOnce);
  if (text === null) return false;
  const keepBody = source.role !== "press";
  const header = [
    `url: ${source.url}`,
    `fetched: ${new Date().toISOString().slice(0, 10)}`,
    `method: ${looksLikePdf(source.url) ? "curl + pdftotext" : bareHost(source.url) === "raw.githubusercontent.com" ? "curl" : "cap browser read"}`,
    `sha256: ${createHash("sha256").update(text).digest("hex")}`,
    `body: ${keepBody ? "full text" : "withheld, press text is copyrighted"}`,
  ].join("\n");
  mkdirSync(ARCHIVE_DIR, { recursive: true });
  writeFileSync(archivePath(source.url), keepBody ? `${header}\n---\n${text}\n` : `${header}\n`);
  return true;
}

export async function allSources(): Promise<Source[]> {
  const seen = new Map<string, Source>();
  for (const story of await loadStories()) {
    for (const entry of story.entries ?? []) {
      for (const source of entry.sources ?? []) {
        const prior = seen.get(source.url);
        // A primary role wins when a URL is cited under two roles.
        if (!prior || (prior.role !== "primary" && source.role === "primary")) seen.set(source.url, source);
      }
    }
  }
  return [...seen.values()];
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  const sources = await allSources();
  const forced = args.filter((a) => a.startsWith("http"));
  const todo = forced.length > 0
    ? sources.filter((s) => forced.includes(s.url))
    : sources.filter((s) => !existsSync(archivePath(s.url)));
  if (args.includes("--list")) {
    for (const s of todo) console.log(s.url);
    process.exit(todo.length > 0 ? 1 : 0);
  }
  const failed: string[] = [];
  for (const s of todo) {
    const ok = await archive(s);
    console.log(`${ok ? "saved " : "FAILED"} ${s.url}`);
    if (!ok) failed.push(s.url);
  }
  console.log(`${todo.length - failed.length} saved, ${failed.length} failed`);
  process.exit(failed.length > 0 ? 1 : 0);
}
