# aiscience.rising.sh

A sourced timeline of AI in the basic sciences, published at
[aiscience.rising.sh](https://aiscience.rising.sh). Each entry says who claimed
what, how it was checked and what happened next, and links its sources. The
editors pick the entries, so the selection is theirs.

This repository holds the data and the validator that keeps it honest. The
website is built from it (see [Architecture](docs/architecture.md)).

## Get started

You need [Bun](https://bun.sh).

```sh
git clone https://github.com/risinghq/aiscience.rising.sh
cd aiscience.rising.sh
bun install
bun run check
```

```
42 stories, 136 entries, 183 entities: ok
```

`bun run check` validates every story, name, bio, glossary term and archive
copy. It prints each problem and exits 1 when there is one.

## An entry

A story is one YAML file in `data/stories/`. Its entries are dated updates,
oldest first.

```yaml
title: AlphaFold and the Nobel Prizes
fields: [biology, chemistry, physics]
summary: Recognition of machine learning and structure prediction by the Nobel committees.
entries:
  - date: 2024-10-08
    title: The Physics prize goes to Hopfield and Hinton
    kind: policy
    summary: The Royal Swedish Academy awarded the 2024 Physics prize to John Hopfield and Geoffrey Hinton "for foundational discoveries and inventions that enable machine learning with artificial neural networks".
    who: [Royal Swedish Academy of Sciences, John Hopfield, Geoffrey Hinton]
    sources:
      - {url: "https://www.nobelprize.org/prizes/physics/2024/press-release/", outlet: NobelPrize.org, date: 2024-10-08, role: primary, checked: read}
```

## What it holds

- Stories of dated entries, each with a `kind` and, for a claim, a `status`.
- Every source marked `primary`, `press` or `social`, and `read` or `partial`.
- A saved text copy of every source, so an entry stays checkable after the
  original page changes.
- A registry of every person, lab, group, model and tool an entry names, each
  with a bio written from the entries' own sources.
- A glossary of terms an outside reader may not know.
- A scout script that lists new leads from feeds, so the editors can triage
  them.

## Documentation

The [manual](docs/README.md) has one page per task. Start with
[Stories and entries](docs/stories.md) to add or change an entry.
[Development](docs/development.md) lists the commands.
