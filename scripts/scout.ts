// Lists new items from sources that need no browser, so an editor can triage
// them into stories. A lead is not a source: read the primary page before
// writing an entry.
//
//   bun scripts/scout.ts            print leads not triaged yet
//   bun scripts/scout.ts --mark     print them, then record them as triaged
//
// State is data/scout-seen.json. Items whose URL an entry already cites are
// skipped. X has no feed here. The `x-queries` printed at the end are searched
// by hand with `cap browser`.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { allSources } from "./archive.ts";

type Lead = { id: string; url: string; title: string; date: string; from: string };

const SEEN = join(import.meta.dir, "..", "data", "scout-seen.json");
const SCIENCE = /\b(math|theorem|conjecture|proof|lean|erd[oő]s|physics|quantum|chemi|materials?|protein|biolog|drug|genom|astronom|telescope|climate|weather|discover|solv|breakthrough|science|scientist|crypto|lattice)/i;

async function get(url: string): Promise<string> {
  const proc = Bun.spawn(["curl", "-sfL", "--max-time", "30", "-H", "User-Agent: aiscience-scout", url], { stdout: "pipe", stderr: "pipe" });
  const out = await new Response(proc.stdout).text();
  return (await proc.exited) === 0 ? out : "";
}

const tag = (xml: string, name: string) =>
  new RegExp(`<${name}[^>]*>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?</${name}>`).exec(xml)?.[1]?.trim() ?? "";

async function feed(from: string, url: string): Promise<Lead[]> {
  const xml = await get(url);
  return [...xml.matchAll(/<(item|entry)[ >][\s\S]*?<\/\1>/g)].map(([block]) => {
    const link = tag(block, "link") || /<link[^>]*href="([^"]+)"/.exec(block)?.[1] || "";
    const date = (tag(block, "pubDate") || tag(block, "updated") || tag(block, "published")).slice(0, 25);
    return { id: link, url: link, title: tag(block, "title"), date, from };
  }).filter((l) => l.url);
}

async function githubCommits(from: string, repo: string): Promise<Lead[]> {
  const rows = JSON.parse((await get(`https://api.github.com/repos/${repo}/commits?per_page=30`)) || "[]");
  return rows.map((c: any) => ({
    id: c.sha,
    url: c.html_url,
    title: String(c.commit.message).split("\n")[0],
    date: c.commit.author.date,
    from,
  }));
}

async function arxiv(from: string, query: string): Promise<Lead[]> {
  const q = encodeURIComponent(query);
  return feed(from, `https://export.arxiv.org/api/query?search_query=${q}&sortBy=submittedDate&sortOrder=descending&max_results=25`);
}

const SOURCES: (() => Promise<Lead[]>)[] = [
  () => githubCommits("openai/math", "openai/math"),
  () => feed("OpenAI news", "https://openai.com/news/rss.xml"),
  () => feed("Google DeepMind blog", "https://deepmind.google/blog/rss.xml"),
  () => arxiv("arXiv: AI-found proofs", 'abs:"Lean" AND (abs:"language model" OR abs:"AI-generated" OR abs:"autoformaliz*")'),
  () => arxiv("arXiv: AI discovery", '(abs:"AI system" OR abs:"language model") AND (abs:"open problem" OR abs:"new result")'),
];

export const X_QUERIES = [
  "AI proof Lean (open problem OR conjecture) min_faves:200",
  "(OpenAI OR Anthropic OR DeepMind) (discovered OR proved OR solved) min_faves:500",
  "AI scientist (physics OR chemistry OR biology OR materials) discovery min_faves:300",
];

if (import.meta.main) {
  const mark = process.argv.includes("--mark");
  const seen: string[] = existsSync(SEEN) ? JSON.parse(readFileSync(SEEN, "utf8")) : [];
  const known = new Set(seen);
  const cited = new Set((await allSources()).map((s) => s.url));
  // A feed can hold years of posts. Only the newest few matter between runs.
  const found = (await Promise.all(SOURCES.map((s) => s().then((r) => r.slice(0, 30)).catch(() => [] as Lead[])))).flat();
  const noise = /customer-stories|^Merge pull request|Lock pull request/;
  const fresh = found.filter((l) => !known.has(l.id) && !cited.has(l.url) && !noise.test(l.url + " " + l.title));
  for (const l of fresh) {
    const flag = SCIENCE.test(l.title) ? "*" : " ";
    console.log(`${flag} ${l.date.slice(0, 10)}  [${l.from}] ${l.title.slice(0, 110)}\n    ${l.url}`);
  }
  console.log(`\n${fresh.length} new of ${found.length} fetched. * matches a science keyword.`);
  console.log("x-queries (search by hand):\n" + X_QUERIES.map((q) => `  ${q}`).join("\n"));
  if (mark) writeFileSync(SEEN, JSON.stringify([...new Set([...seen, ...found.map((l) => l.id)])].sort(), null, 0) + "\n");
}
