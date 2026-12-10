# Stories and entries

Add a file `data/stories/<slug>.yaml`, then run `bun run check`. The file name
without `.yaml` is the story's address.

```yaml
title: AI findings in cryptography
fields: [math, cross-field]
summary: One sentence on what the storyline is.
entries:
  - date: 2026-11-30
    title: What happened, as a headline
    kind: result
    status: claimed
    summary: What happened, who did it, and how it was checked.
    who: [Anthropic, Cryptography Incident Review Group]
    sources:
      - {url: "https://cirg.org/statements/1/", outlet: "CIRG (Initial Assessment)", date: 2026-11-30, role: primary, checked: read}
```

A story is a storyline. Its entries are dated updates, oldest first. The check
fails on an entry older than the one before it.

## Fields

| Field | Values |
| --- | --- |
| `fields` (story) | math, physics, chemistry, materials, biology, astronomy, earth, cross-field |
| `kind` | claim, result, release, tool, critique, policy, dispute, correction |
| `status` (optional) | claimed, confirmed, disputed, retracted, ongoing, unclear |
| source `role` | primary (the party itself), press, social |
| source `checked` | read (whole page read), partial (header, abstract or snippet only) |

Every entry needs a `title`, a `summary`, a non-empty `who` and at least one
source. A source needs `url`, `outlet`, `role` and `checked`. Its `date` is
optional. The values are defined in [`scripts/schema.ts`](../scripts/schema.ts).

## Summaries

Order each entry summary from what happened and who did it, to the result or
mechanism, to how it was checked, its limits, or what followed. Keep each
paragraph to one idea and at most 90 words (`bun run check` fails above that
limit). When an entry needs more than one paragraph, write `summary: |-` and
separate paragraphs with a blank line:

```yaml
    summary: |-
      First paragraph: what happened and who did it.

      Second paragraph: the result, check, or limit.
```

## Status

`status` marks a claim as of the latest source. An entry that reports an event
with no claim to check, such as a policy, a release or a critique, has no
`status`.

## Dates

A date is `YYYY-MM` or `YYYY-MM-DD`. Dates come from the source. When the source
gives none, the summary says where the date came from.

## Sources

Every entry cites sources, and each source needs a saved copy (see
[Archive](archive.md)).

An entry with `partial` sources says so in its summary. A claim that is
search-only is not recorded until a page has been opened.

X and other social posts are leads. They go in as sources only when a named
person or lab said something on the record.

## Who

`who` lists the names or aliases of the people, labs, groups, models and tools
the entry names. Each must be registered (see
[People and groups](entities.md)), and one entity appears once per entry.
