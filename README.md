# aiscience.rising.sh

The data behind a sourced timeline of AI in the basic sciences. Each entry
records who claimed what, how it was checked and what happened next, and links
its sources. A validator checks the files. The website reads them from here.

## Get started

Requires [Bun](https://bun.sh).

```sh
git clone https://github.com/risinghq/aiscience.rising.sh
cd aiscience.rising.sh
bun install
bun run check
```

```
42 stories, 136 entries, 183 entities: ok
```

`bun run check` prints each problem and exits 1 when there is one.

## Example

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

## Contents

- Stories of dated entries. Each source is marked `primary`, `press` or
  `social`, and `read` or `partial`.
- A saved text copy of every source.
- A registry of the people, labs, groups, models and tools entries name, with
  a bio for each.
- A glossary of terms an outside reader may not know.
- A script that lists new leads from feeds for triage.

## Documentation

The [manual](docs/README.md) has one page per task. To add an entry, read
[Stories and entries](docs/stories.md).
