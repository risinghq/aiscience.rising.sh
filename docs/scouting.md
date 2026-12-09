# Scouting

`bun scripts/scout.ts` lists leads that no entry cites and no one has triaged.
A lead is not a source: read its primary page before you write an entry.

```sh
bun scripts/scout.ts          # print new leads
bun scripts/scout.ts --mark   # print them, then record them as triaged
```

```
* 2026-12-08  [OpenAI news] Example title
    https://openai.com/index/example/

12 new of 140 fetched. * matches a science keyword.
```

Each lead shows its date, its source, its title and its URL. A `*` marks a
title that matches a science keyword.

## Sources

`SOURCES` in [`scripts/scout.ts`](../scripts/scout.ts) lists them: the
`openai/math` commits, the OpenAI, Google DeepMind, Google Research,
blog.google and Terence Tao feeds, the OpenAI science listing, the Anthropic
sitemap (`/research/` and `/news/`), Quanta and two arXiv queries.

- Only the last 60 days count.
- A lead with no readable date, such as a sitemap page, shows until a run marks
  it.
- A source that fails adds nothing to the list.
- Every fetch goes through [`scripts/polite.ts`](../scripts/polite.ts). It
  spaces requests per host (20 seconds for X, 4 for arXiv, 3 for the GitHub API,
  2.5 for the rest). It retries a failure after 10 and 45 seconds, and skips a
  host after three failures in a row. X answers a burst of requests with a
  temporary timeout, and arXiv asks API clients to wait three seconds between
  calls.

The script also prints three X queries. Search them by hand in a browser.

## Triage

1. Open each lead's primary page. Write an entry from it, or drop the lead.
2. Run `bun scripts/scout.ts --mark`. It records every lead it found in
   `data/scout-seen.json`, so the next run shows only what is new.
