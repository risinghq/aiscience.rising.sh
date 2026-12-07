import { cp, mkdir, rm } from "node:fs/promises";
import { join } from "node:path";
import { loadStories, type LoadedStory } from "./load.ts";
import { FIELDS, STATUSES, type Entry } from "./schema.ts";

const SITE = "https://aiscience.rising.sh";
const root = join(import.meta.dir, "..");
const out = join(root, "dist");

const escape = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function formatDate(date: string): string {
  const [year, month, day] = String(date).split("-");
  if (!month) return year;
  const name = MONTHS[Number(month) - 1];
  return day ? `${Number(day)} ${name} ${year}` : `${name} ${year}`;
}

const latest = (story: LoadedStory): Entry => story.entries[story.entries.length - 1];
const sortKey = (date: string) => String(date).padEnd(10, "9");

function byRecency(stories: LoadedStory[]): LoadedStory[] {
  return [...stories].sort((a, b) => sortKey(latest(b).date).localeCompare(sortKey(latest(a).date)));
}

function layout(opts: { title: string; description: string; path: string; body: string; script?: boolean }): string {
  const url = SITE + opts.path;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(opts.title)}</title>
<meta name="description" content="${escape(opts.description)}">
<link rel="canonical" href="${url}">
<link rel="alternate" type="application/atom+xml" title="AI and the basic sciences" href="/feed.xml">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<meta property="og:title" content="${escape(opts.title)}">
<meta property="og:description" content="${escape(opts.description)}">
<meta property="og:url" content="${url}">
<meta property="og:type" content="website">
<link rel="stylesheet" href="/style.css">
</head>
<body>
<a class="skip" href="#main">Skip to the content</a>
${opts.body}
${opts.script ? '<script src="/filter.js" defer></script>' : ""}
</body>
</html>
`;
}

function rail(extra = ""): string {
  return `<header class="rail">
  <p class="name"><a href="/">AI and the basic sciences</a></p>
  <p class="lede">A dated record of what AI systems have claimed, shown, released and had disputed in mathematics and the natural sciences. Each story collects its updates. Each update links its sources, primary first.</p>
  ${extra}
  <nav class="links"><a href="/data.json">JSON</a><a href="/feed.xml">Feed</a><a href="https://github.com/risinghq/aiscience.rising.sh">Source</a></nav>
</header>`;
}

function chip(kind: "status" | "field", value: string): string {
  return `<span class="chip chip-${kind}" data-${kind}="${value}">${value}</span>`;
}

function filters(stories: LoadedStory[]): string {
  const fieldCounts = new Map<string, number>();
  const statusCounts = new Map<string, number>();
  for (const story of stories) {
    for (const f of story.fields) fieldCounts.set(f, (fieldCounts.get(f) ?? 0) + 1);
    for (const s of new Set(story.entries.map((e) => e.status))) statusCounts.set(s, (statusCounts.get(s) ?? 0) + 1);
  }
  const group = (label: string, key: string, order: readonly string[], counts: Map<string, number>) =>
    `<fieldset class="filter" data-filter="${key}"><legend>${label}</legend>${order
      .filter((v) => counts.has(v))
      .map((v) => `<button type="button" data-value="${v}" aria-pressed="false">${v}<span>${counts.get(v)}</span></button>`)
      .join("")}</fieldset>`;
  return `<div class="filters" hidden>${group("Field", "field", FIELDS, fieldCounts)}${group(
    "Status in any update",
    "status",
    STATUSES,
    statusCounts,
  )}</div>`;
}

function storyCard(story: LoadedStory): string {
  const last = latest(story);
  const first = story.entries[0];
  const range = first.date === last.date ? formatDate(last.date) : `${formatDate(first.date)} to ${formatDate(last.date)}`;
  const statuses = [...new Set(story.entries.map((e) => e.status))];
  return `<article class="story" data-fields="${story.fields.join(" ")}" data-statuses="${statuses.join(" ")}">
  <p class="meta"><time>${range}</time>${story.fields.map((f) => chip("field", f)).join("")}</p>
  <h2><a href="/stories/${story.slug}/">${escape(story.title)}</a></h2>
  <p class="summary">${escape(story.summary)}</p>
  <p class="latest"><span class="count">${story.entries.length} ${story.entries.length === 1 ? "update" : "updates"}</span>
    Latest: ${chip("status", last.status)} ${escape(last.title)}</p>
</article>`;
}

function homePage(stories: LoadedStory[]): string {
  const ordered = byRecency(stories);
  const entries = stories.reduce((n, s) => n + s.entries.length, 0);
  const body = `<div class="shell">
${rail(`<p class="count-line">${stories.length} stories, ${entries} updates.</p>${filters(stories)}`)}
<main id="main" class="content">
  <p class="empty" hidden>No story matches these filters.</p>
  ${ordered.map(storyCard).join("\n")}
</main>
</div>`;
  return layout({
    title: "AI and the basic sciences",
    description:
      "A dated record of what AI systems have claimed, shown, released and had disputed in mathematics and the natural sciences.",
    path: "/",
    body,
    script: true,
  });
}

function sourceLine(source: Entry["sources"][number]): string {
  const date = source.date ? `<time>${formatDate(source.date)}</time>` : "";
  const partial =
    source.checked === "partial" ? `<span class="partial" title="Only part of this source was read">partly read</span>` : "";
  return `<li><span class="role role-${source.role}">${source.role}</span><a href="${escape(source.url)}" rel="noopener">${escape(source.outlet)}</a>${date}${partial}</li>`;
}

function entryBlock(entry: Entry): string {
  const sources = [...entry.sources].sort((a, b) => Number(b.role === "primary") - Number(a.role === "primary"));
  return `<li class="entry">
  <p class="meta"><time>${formatDate(entry.date)}</time>${chip("status", entry.status)}<span class="kind">${entry.kind}</span></p>
  <h3>${escape(entry.title)}</h3>
  <p>${escape(entry.summary)}</p>
  <p class="who"><span>People and groups</span> ${entry.who.map(escape).join(", ")}</p>
  <ul class="sources">${sources.map(sourceLine).join("")}</ul>
</li>`;
}

function storyPage(story: LoadedStory): string {
  const body = `<div class="shell">
${rail(`<p class="back"><a href="/">All stories</a></p>`)}
<main id="main" class="content">
  <article>
    <p class="meta">${story.fields.map((f) => chip("field", f)).join("")}</p>
    <h1>${escape(story.title)}</h1>
    <p class="summary">${escape(story.summary)}</p>
    <ol class="entries">${[...story.entries].reverse().map(entryBlock).join("\n")}</ol>
  </article>
</main>
</div>`;
  return layout({
    title: `${story.title} - AI and the basic sciences`,
    description: story.summary,
    path: `/stories/${story.slug}/`,
    body,
  });
}

function notFound(): string {
  return layout({
    title: "Not found - AI and the basic sciences",
    description: "This page does not exist.",
    path: "/404.html",
    body: `<div class="shell">${rail()}<main id="main" class="content"><h1>Not found</h1><p class="summary"><a href="/">Back to the timeline</a></p></main></div>`,
  });
}

function atom(stories: LoadedStory[]): string {
  const items = stories
    .flatMap((story) => story.entries.map((entry) => ({ story, entry })))
    .sort((a, b) => sortKey(b.entry.date).localeCompare(sortKey(a.entry.date)))
    .slice(0, 60);
  const stamp = (date: string) => `${String(date).padEnd(10, "-01").slice(0, 10)}T00:00:00Z`;
  const updated = items.length ? stamp(items[0].entry.date) : "2026-01-01T00:00:00Z";
  return `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
<title>AI and the basic sciences</title>
<id>${SITE}/</id>
<link href="${SITE}/"/>
<link rel="self" href="${SITE}/feed.xml"/>
<updated>${updated}</updated>
${items
  .map(
    ({ story, entry }) => `<entry>
<title>${escape(story.title)}: ${escape(entry.title)}</title>
<id>${SITE}/stories/${story.slug}/#${entry.date}-${entry.kind}</id>
<link href="${SITE}/stories/${story.slug}/"/>
<updated>${stamp(entry.date)}</updated>
<summary>${escape(entry.summary)}</summary>
</entry>`,
  )
  .join("\n")}
</feed>
`;
}

async function write(path: string, content: string) {
  const full = join(out, path);
  await mkdir(join(full, ".."), { recursive: true });
  await Bun.write(full, content);
}

const stories = await loadStories();
await rm(out, { recursive: true, force: true });
await cp(join(root, "site"), out, { recursive: true });
await write("index.html", homePage(stories));
for (const story of stories) await write(`stories/${story.slug}/index.html`, storyPage(story));
await write("404.html", notFound());
await write("feed.xml", atom(stories));
await write("data.json", JSON.stringify(byRecency(stories).map(({ file, ...story }) => story), null, 2));
console.log(`built ${stories.length} stories into dist/`);
