# Working rules

Read [docs/README.md](docs/README.md) for the manual. Run `bun run check` and
`bun run test` before you finish.

## Writing a summary

A reader outside the field reads a summary. Write for that reader.

- Open with what happened, in plain words, and who did it.
- Name every thing. Write "the 20 November Riemann hypothesis proof", not "the
  November proof".
- Describe a file or code by what it is: "an archive of 41 Lean files", not "a
  tarball".
- Explain a specialist term once in plain words, or add it to the glossary.
- Keep a number only when it carries the claim.
- Order an entry from what happened and who did it, to the result or mechanism, to how it was checked and what followed.
- Keep each paragraph under 90 words (`bun run check` enforces this). Split longer summaries into short paragraphs using YAML `|-` with blank lines between them.
