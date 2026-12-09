# Archive

`data/archive/` holds one text copy of every source an entry cites. A copy keeps
an entry checkable after an author edits a page or post, and spares the original
site a second fetch.

```sh
bun scripts/archive.ts            # save a copy of every source that has none
bun scripts/archive.ts --list     # print the sources with no copy; exit 1 if any
bun scripts/archive.ts URL...     # fetch these URLs again and replace their copies
```

The script prints `saved` or `FAILED` for each URL, and exits 1 when any
failed. A page is read in a browser, so the script needs one. A PDF is
fetched with `curl` and `pdftotext`, and so is an arXiv abstract link, which the
script turns into the paper's PDF. A `raw.githubusercontent.com` file is fetched with `curl`.

## A copy

The name comes from the URL: its host and path, then six characters of its
SHA-1. The header says where the text came from.

```
url: https://arxiv.org/abs/2611.09716
fetched: 2026-12-07
method: curl + pdftotext
sha256: dec736a844ad10f965cf2774574356c7e3d0d0e98d59f38e4a9d86ee681e658c
body: full text
---
```

Primary and social sources keep the full text. Press sources keep the header
and the hash only (`body: withheld, press text is copyrighted`), because press
text is copyrighted and the repository is public. When one URL appears under two
roles, the primary role decides.

`bun run check` fails on a source with no copy.
