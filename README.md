# aiscience.rising.sh

A timeline of AI in the basic sciences. Each entry says who claimed what, how
it was checked and what happened next, and links its sources. The editors pick
the entries, so the selection is theirs.

Every entry carries sources. A script lists new leads. The editors triage them
by hand (see Scouting).

## Data

One YAML file per story in `data/stories/`. A story is a storyline. Its
entries are dated updates, oldest first.

| Field | Values |
| --- | --- |
| `fields` | math, physics, chemistry, materials, biology, astronomy, earth, cross-field |
| `kind` | claim, result, release, tool, critique, policy, dispute, correction |
| `status` | claimed, confirmed, disputed, retracted, ongoing, unclear (optional) |
| source `role` | primary (the party itself), press, social |
| source `checked` | read (whole page read), partial (header, abstract or snippet only) |

`status` marks a claim as of the latest source. An entry that reports an event
with no claim to check, such as a policy, a release or a critique, has no
`status`. An entry with `partial` sources says so in its summary. A claim that
is search-only is not recorded until a page has been opened.

A date is `YYYY-MM` or `YYYY-MM-DD`. Dates come from the source. When the
source gives none, the summary says where the date came from.

X and other social posts are leads. They go in as sources only when a named
person or lab said something on the record.

### Writing summaries

A summary is read by someone outside the field.

- Open with what happened, in plain words, and who did it.
- Name every thing. Write "the 20 November Riemann hypothesis proof", not
  "the November proof".
- Describe a file or code by what it is: "an archive of 41 Lean files", not
  "a tarball".
- Explain a specialist term once in plain words, or add it to the glossary.
- Keep a number only when it carries the claim.

### Glossary

`data/glossary.yaml` lists terms a reader may not know. A term has `term`,
optional `aliases`, a plain `meaning` and an optional `url`. Matching is
case-sensitive and whole-word. The site links the first use of each term in an
entry summary to a note under the entry. `bun run check` fails on a duplicate
term or alias, a missing meaning, a url that is not https and a term no
summary uses.

### People and groups

`data/entities.yaml` registers every person, org, group, model and tool an
entry can name. An entity has a `name`, a `kind`, optional `aliases` and
optional `affiliations` (names of other entities). A story's `who` lists
names or aliases, and each must resolve to an entity. `bun run check` fails on
an unknown name, an entity named twice in one entry, a reused alias, a
dangling affiliation and an entity no entry names. A page for an entity lists
the entries that name it or anyone affiliated to it, so Google DeepMind's page
includes its researchers' entries.

`data/bios.yaml` gives every entity a `bio` (two or three plain sentences on who
it is) with `bioSources`, the URLs they rest on, or lists it under `none` with
the reason it has no bio. Write a bio from the entries and the sources they
cite, not from an encyclopedia, and state only facts a cited source supports.
`bun run check` fails on an entity with neither, on a bio without sources, on a
source that no entry cites, and on a bio written inline in `entities.yaml`.

### Archive

`data/archive/` holds one text copy of every source, named from the URL. The
header gives the URL, the fetch date, the method and a SHA-256 of the text. A
copy keeps an entry checkable after an author edits a page or post, and spares
the original site a second fetch. Primary and social sources keep the full
text. Press sources keep the header and hash only, because press text is
copyrighted. `bun run check` fails on a source with no copy.

### Scouting

`bun scripts/scout.ts` lists leads that no entry cites and no one has triaged.
Each line gives the date, the source, the title and the URL. A `*` marks a
title that matches a science keyword.

Sources are the `openai/math` commits, the OpenAI, Google DeepMind, Google
Research, blog.google and Tao feeds, the OpenAI science listing, the Anthropic
sitemap (`/research/` and `/news/`), Quanta and two arXiv queries
(`SOURCES` in `scripts/scout.ts`). Only the last 60 days count. A lead without
a readable date, such as a sitemap page, always shows until it is marked.
Every fetch goes through `scripts/polite.ts`, which spaces requests per host
and stops a host after three failures. A source that fails adds nothing.

The script also prints three X queries. Run them by hand with `cap browser`.

To triage:

1. Open each lead's primary page. Write an entry from it, or drop the lead.
2. Run `bun scripts/scout.ts --mark`. It records every lead it found in
   `scout-seen.json`, so the next run shows only what is new.

## Site

This repository holds the data and its validator. The site is
[`sites/aiscience.rising.sh`](https://github.com/risinghq/rising.sh/tree/master/sites/aiscience.rising.sh)
in the rising.sh repository, which mounts this one as a submodule and imports
`scripts/schema.ts` for its types. It prerenders every story to HTML and builds
the Open Graph cards, the JSON export, the feed and the sitemap.

## Commands

```sh
bun run check   # validate every story file and its archive copies
bun scripts/archive.ts   # save copies of sources that have none (needs cap browser)
bun scripts/scout.ts [--mark]   # list new leads; --mark records them as triaged
bun run test    # validator and scout tests
```
