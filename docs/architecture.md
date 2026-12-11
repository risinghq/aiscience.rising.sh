# Architecture

This repository is data plus the code that validates it. The website that shows
the data is
[`sites/aiscience.rising.sh`](https://github.com/risinghq/rising.sh/tree/master/sites/aiscience.rising.sh)
in the rising.sh repository. That repository mounts this one at
`sites/aiscience.rising.sh/data` as a git submodule, and its deploy builds this
repository's master. Any push to master runs
[`publish.yml`](../.github/workflows/publish.yml), which starts that deploy with
a token from the `rising-publish` GitHub App. The org variable
`PUBLISH_CLIENT_ID` and the org secret `PUBLISH_APP_KEY` hold the app's client
id and private key.

## The path of a check

`bun run check` runs [`scripts/check.ts`](../scripts/check.ts):

1. [`load.ts`](../scripts/load.ts) parses `data/stories/*.yaml`,
   `entities.yaml`, `bios.yaml` and `glossary.yaml` with `Bun.YAML`. A story's
   slug is its file name without `.yaml`.
2. [`schema.ts`](../scripts/schema.ts) validates each story and its entries,
   builds the entity registry, joins the bios into it, and checks every `who`
   name and every bio source. It returns the registry and a list of errors.
3. [`glossary.ts`](../scripts/glossary.ts) checks the glossary against the
   summaries of every story and entry.
4. [`archive.ts`](../scripts/archive.ts) lists every source and the check
   requires a copy in `data/archive/` for each.
5. `check.ts` prints the errors and exits 1, or prints the counts.

## Data

| Path | Owns |
| --- | --- |
| `data/stories/` | One YAML file per story. |
| `data/entities.yaml` | Every name an entry can use in `who`. |
| `data/bios.yaml` | A bio for each entity, or the reason it has none. |
| `data/glossary.yaml` | Terms a reader may not know. |
| `data/archive/` | One text copy of every source. |
| `data/scout-seen.json` | The lead IDs the editors have triaged. |

The types and rules for the first four live in `schema.ts` and `glossary.ts`.

## Scripts

| Script | Does |
| --- | --- |
| `check.ts` | Runs every validator. |
| `schema.ts` | Story, entity and bio types and validation. |
| `glossary.ts` | Glossary validation, and `annotate`, which finds each term's first use in a text. |
| `load.ts` | Reads the YAML files. |
| `archive.ts` | Saves the source copies and holds the list of sources. |
| `scout.ts` | Lists new leads from feeds. |
| `polite.ts` | Spaces out requests per host for `archive.ts` and `scout.ts`. |

## The website

The site imports `scripts/schema.ts` and `scripts/glossary.ts` for its types and
validation, and reads the YAML files as text. It renders every story, entry and
entity page to HTML at build time, and writes the Open Graph cards, `data.json`,
`feed.xml` (Atom) and `sitemap.xml`.
