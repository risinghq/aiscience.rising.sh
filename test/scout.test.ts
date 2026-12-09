import { expect, test } from "bun:test";
import { paperId, parseFeed, parseLinks, parseSitemap } from "../scripts/scout.ts";

test("an RSS item becomes a lead with an ISO date", () => {
  const xml = `<rss><channel><item><title><![CDATA[A game you cannot win]]></title>
    <link>https://research.google/blog/a-game/</link>
    <pubDate>Tue, 08 Dec 2026 22:34:04 +0000</pubDate></item></channel></rss>`;
  expect(parseFeed(xml, "Google Research blog")).toEqual([
    {
      id: "https://research.google/blog/a-game/",
      url: "https://research.google/blog/a-game/",
      title: "A game you cannot win",
      date: "2026-12-08T22:34:04.000Z",
      from: "Google Research blog",
    },
  ]);
});

test("an Atom entry takes its link from href", () => {
  const xml = `<feed><entry><title>New paper</title><link href="https://arxiv.org/abs/2612.1v1"/>
    <published>2026-12-07T10:00:00Z</published></entry></feed>`;
  expect(parseFeed(xml, "arXiv")[0]).toMatchObject({ url: "https://arxiv.org/abs/2612.1v1", date: "2026-12-07T10:00:00.000Z" });
});

test("a sitemap yields only pages under the prefix, titled by slug", () => {
  const xml = `<urlset><url><loc>https://www.anthropic.com/news/vibe-physics</loc></url>
    <url><loc>https://www.anthropic.com/careers</loc></url></urlset>`;
  const leads = parseSitemap(xml, "Anthropic", "https://www.anthropic.com/news/");
  expect(leads.map((lead) => [lead.url, lead.title])).toEqual([["https://www.anthropic.com/news/vibe-physics", "vibe physics"]]);
});

test("a listing page yields each matching link once, resolved against its base", () => {
  const html = `<a href="/index/gpt-6-astra/">a</a><a href="/index/gpt-6-astra/#top">b</a><a href="/about/">c</a>`;
  const leads = parseLinks(html, "https://openai.com", "OpenAI science", /openai\.com\/index\//);
  expect(leads.map((lead) => lead.url)).toEqual(["https://openai.com/index/gpt-6-astra/"]);
});

test("a cited URL and a feed URL for one page match despite slash, www and arXiv version", () => {
  expect(paperId("https://www.anthropic.com/news/x/")).toBe(paperId("https://anthropic.com/news/x"));
  expect(paperId("https://arxiv.org/pdf/2611.09822v2.pdf")).toBe(paperId("https://arxiv.org/abs/2611.09822"));
});
