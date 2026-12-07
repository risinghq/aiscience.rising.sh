# aiscience.rising.sh

A neutral timeline of AI in the basic sciences. It records what was claimed,
what was checked and what happened next. It does not rate any of it as good or
bad.

The first stage is gathering. Every entry carries sources. Nothing is
automated yet.

## Data

One YAML file per story in `data/stories/`. A story is a storyline. Its
entries are dated updates, oldest first.

| Field | Values |
| --- | --- |
| `fields` | math, physics, chemistry, materials, biology, astronomy, earth, cross-field |
| `kind` | claim, result, release, tool, critique, policy, dispute, correction |
| `status` | claimed, confirmed, disputed, retracted, ongoing, unclear |
| source `role` | primary (the party itself), press, social |
| source `checked` | read (whole page read), partial (header, abstract or snippet only) |

`status` describes the claim as of the latest source, not our own judgement.
An entry with `partial` sources says so in its summary. A claim that is
search-only is not recorded until a page has been opened.

A date is `YYYY-MM` or `YYYY-MM-DD`. Dates come from the source. When the
source gives none, the summary says where the date came from.

X and other social posts are leads. They go in as sources only when a named
person or lab said something on the record.

## Site

`scripts/build.ts` reads the YAML and writes a static site to `dist/`. Every
page is plain HTML, so the timeline reads without JavaScript. `site/filter.js`
adds the field and status filters and nothing else. The build also writes
`data.json` (every story) and `feed.xml` (the 60 newest updates). Cloudflare
serves `dist/` as the Worker in `wrangler.jsonc`.

## Commands

```sh
bun run check     # validate every story file
bun run test      # validator and build tests
bun run build     # write dist/
bun run preview   # build and serve dist/ on :5300
```
