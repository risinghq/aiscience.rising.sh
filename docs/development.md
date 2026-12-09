# Development

Run these from the repository root. Bun installs the dependencies.

```sh
bun install
bun run check                   # validate every story, name, bio, term and archive copy
bun run test                    # validator, glossary, politeness and scout tests
bun scripts/archive.ts          # save copies of sources that have none (needs cap browser)
bun scripts/scout.ts [--mark]   # list new leads; --mark records them as triaged
```

`bun run check` prints one problem per line and exits 1 when there is any.
Otherwise it prints the counts:

```
42 stories, 136 entries, 183 entities: ok
```

CI runs `bun run check` and `bun test` on every pull request and on every push
to `master` ([`.github/workflows/ci.yml`](../.github/workflows/ci.yml)).

## Tests

[`test/`](../test) holds one test file for each of `schema`, `glossary`,
`polite` and `scout`.
