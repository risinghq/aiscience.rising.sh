# Glossary

Add a term to [`data/glossary.yaml`](../data/glossary.yaml) when a summary uses
a word a reader may not know.

```yaml
- term: Lean
  meaning: A programming language and proof checker. A proof written in Lean is checked step by step by the computer, so a finished proof has no gaps.
  url: https://lean-lang.org/
```

| Key | Meaning |
| --- | --- |
| `term` | The text as a summary writes it. |
| `aliases` | Other spellings of the same term. Optional. |
| `meaning` | One or two plain sentences. |
| `url` | A page that explains the term at more length. Optional, https only. |

Matching is case-sensitive and whole-word. Where two terms overlap, the longer
one wins. The site links the first use of each term in an entry summary to a
note under the entry.

`bun run check` fails on a duplicate term or alias, a missing meaning, a `url`
that is not https, and a term that no summary uses.
