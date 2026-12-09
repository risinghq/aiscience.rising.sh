# People and groups

[`data/entities.yaml`](../data/entities.yaml) registers every person, org,
group, model and tool that an entry can name in `who`. Register a name before
you use it.

```yaml
- {name: Google, kind: org}
- {name: Google DeepMind, kind: org, affiliations: [Google]}
```

| Key | Meaning |
| --- | --- |
| `name` | The name an entry writes. |
| `kind` | person, org, group, model or tool. |
| `aliases` | Other spellings an entry may use in `who`. Optional. |
| `affiliations` | Names of other entities this one belongs or belonged to. Optional. |

An entity's page lists the entries that name it or anyone affiliated to it, so
Google DeepMind's page includes its researchers' entries.

`bun run check` fails on:

- a `who` name that is not registered;
- an entity named twice in one entry;
- an alias that two entities share;
- an affiliation that names no entity;
- two names that make the same page address;
- an entity that no entry names.

## Bios

[`data/bios.yaml`](../data/bios.yaml) gives every entity a `bio`, or lists it
under `none` with the reason it has none.

```yaml
bios:
  - name: Google DeepMind
    bio: Google DeepMind is Google's AI research lab. ...
    bioSources:
      - https://blog.google/innovation-and-ai/technology/research/gemini-for-science-io-2026/
none:
  - name: Scale AI
    reason: Sources only list it as a creator of Humanity's Last Exam in Epoch's review. They do not say what the company is.
```

A bio is two or three plain sentences on who the entity is. Write it from the
entries and the sources they cite, not from an encyclopedia. State only facts a
cited source supports.

`bun run check` fails on:

- an entity with neither a bio nor a reason;
- a bio without `bioSources`;
- a `bioSources` URL that no entry cites;
- a bio written inline in `entities.yaml`;
- a name in `bios.yaml` that is not an entity, or that appears twice.
