export const FIELDS = ["math", "physics", "chemistry", "materials", "biology", "astronomy", "earth", "cross-field"] as const;
export const KINDS = ["claim", "result", "release", "tool", "critique", "policy", "dispute", "correction"] as const;
export const STATUSES = ["claimed", "confirmed", "disputed", "retracted", "ongoing", "unclear"] as const;
export const ROLES = ["primary", "press", "social"] as const;
export const CHECKED = ["read", "partial"] as const;
export const MAX_PARAGRAPH_WORDS = 90;

export type Source = {
  url: string;
  outlet: string;
  date?: string;
  role: (typeof ROLES)[number];
  checked: (typeof CHECKED)[number];
};

export type Entry = {
  date: string;
  title: string;
  kind: (typeof KINDS)[number];
  status?: (typeof STATUSES)[number];
  summary: string;
  who: string[];
  sources: Source[];
};

export type Story = {
  title: string;
  fields: (typeof FIELDS)[number][];
  summary: string;
  entries: Entry[];
};

const DATE = /^\d{4}-\d{2}(-\d{2})?$/;

function oneOf(errors: string[], where: string, key: string, value: unknown, allowed: readonly string[]) {
  if (typeof value !== "string" || !allowed.includes(value)) {
    errors.push(`${where}: ${key} must be one of ${allowed.join(", ")}, got ${JSON.stringify(value)}`);
  }
}

function text(errors: string[], where: string, key: string, value: unknown) {
  if (typeof value !== "string" || value.trim() === "") errors.push(`${where}: ${key} is required`);
}

/** Returns every problem in a parsed story file. An empty list means it is valid. */
export function validateStory(file: string, story: any): string[] {
  const errors: string[] = [];
  text(errors, file, "title", story?.title);
  text(errors, file, "summary", story?.summary);
  if (!Array.isArray(story?.fields) || story.fields.length === 0) errors.push(`${file}: fields must be a non-empty list`);
  else story.fields.forEach((f: unknown) => oneOf(errors, file, "fields[]", f, FIELDS));
  if (!Array.isArray(story?.entries) || story.entries.length === 0) {
    errors.push(`${file}: entries must be a non-empty list`);
    return errors;
  }
  story.entries.forEach((e: any, i: number) => {
    const where = `${file} entry ${i + 1}`;
    if (typeof e?.date !== "string" || !DATE.test(e.date)) errors.push(`${where}: date must be YYYY-MM or YYYY-MM-DD`);
    text(errors, where, "title", e?.title);
    text(errors, where, "summary", e?.summary);
    if (typeof e?.summary === "string" && e.summary.trim() !== "") {
      e.summary
        .trim()
        .split(/\n\s*\n/)
        .forEach((para: string, p: number) => {
          const words = para.trim().split(/\s+/).filter(Boolean).length;
          if (words > MAX_PARAGRAPH_WORDS) {
            errors.push(
              `${where}: summary paragraph ${p + 1} has ${words} words (max ${MAX_PARAGRAPH_WORDS}); split into shorter paragraphs`,
            );
          }
        });
    }
    oneOf(errors, where, "kind", e?.kind, KINDS);
    if (e?.status !== undefined) oneOf(errors, where, "status", e.status, STATUSES);
    if (!Array.isArray(e?.who) || e.who.length === 0) errors.push(`${where}: who must be a non-empty list`);
    if (!Array.isArray(e?.sources) || e.sources.length === 0) {
      errors.push(`${where}: an entry needs at least one source`);
      return;
    }
    e.sources.forEach((s: any, j: number) => {
      const sw = `${where} source ${j + 1}`;
      if (typeof s?.url !== "string" || !/^https?:\/\/\S+$/.test(s.url)) errors.push(`${sw}: url must be a full http(s) address`);
      text(errors, sw, "outlet", s?.outlet);
      if (s?.date !== undefined && !DATE.test(String(s.date))) errors.push(`${sw}: date must be YYYY-MM or YYYY-MM-DD`);
      oneOf(errors, sw, "role", s?.role, ROLES);
      oneOf(errors, sw, "checked", s?.checked, CHECKED);
    });
  });
  for (let i = 1; i < story.entries.length; i++) {
    const length = Math.min(String(story.entries[i].date).length, String(story.entries[i - 1].date).length);
    if (String(story.entries[i].date).slice(0, length) < String(story.entries[i - 1].date).slice(0, length)) {
      errors.push(`${file}: entries must run oldest first (entry ${i + 1} is older than entry ${i})`);
    }
  }
  return errors;
}

export const ENTITY_KINDS = ["person", "org", "group", "model", "tool"] as const;

/** A person, lab, group, model or tool that entries name in `who`. */
export type Entity = {
  name: string;
  kind: (typeof ENTITY_KINDS)[number];
  /** Other spellings an entry may use in `who`. */
  aliases?: string[];
  /** Names of the orgs or groups this entity belongs or belonged to. */
  affiliations?: string[];
  /** Two or three plain sentences on who this is, written from the entries and their sources. */
  bio?: string;
  /** Source URLs the bio rests on. Each must also be a source of some entry. */
  bioSources?: string[];
};

export type IndexedEntity = Entity & { slug: string };

export type Registry = {
  entities: IndexedEntity[];
  /** The entity a `who` name or alias stands for. */
  resolve(name: string): IndexedEntity | undefined;
  /** The entity's name and the names of everyone affiliated to it, directly or through another. */
  family(name: string): Set<string>;
  errors: string[];
};

export function slugify(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Indexes the entity list and reports every problem in it. */
export function buildRegistry(list: unknown): Registry {
  const errors: string[] = [];
  const entities: IndexedEntity[] = [];
  const byName = new Map<string, IndexedEntity>();
  const claim = (label: string, entity: IndexedEntity) => {
    const taken = byName.get(label);
    if (taken && taken !== entity) errors.push(`entities: "${label}" names both ${taken.name} and ${entity.name}`);
    byName.set(label, entity);
  };
  if (!Array.isArray(list)) errors.push("entities: the file must be a list");
  for (const [i, raw] of (Array.isArray(list) ? list : []).entries()) {
    const where = `entities[${i + 1}]`;
    text(errors, where, "name", raw?.name);
    oneOf(errors, where, "kind", raw?.kind, ENTITY_KINDS);
    if (typeof raw?.name !== "string" || raw.name.trim() === "") continue;
    const entity: IndexedEntity = { ...raw, slug: slugify(raw.name) };
    entities.push(entity);
    claim(entity.name, entity);
    for (const alias of raw.aliases ?? []) claim(alias, entity);
  }
  const slugs = new Map<string, string>();
  for (const entity of entities) {
    const other = slugs.get(entity.slug);
    if (other) errors.push(`entities: "${entity.name}" and "${other}" share the page address ${entity.slug}`);
    slugs.set(entity.slug, entity.name);
    for (const parent of entity.affiliations ?? []) {
      if (!byName.has(parent)) errors.push(`entities: ${entity.name} is affiliated to unknown "${parent}"`);
    }
  }
  const family = (name: string) => {
    const found = new Set<string>();
    const root = byName.get(name);
    if (root) found.add(root.name);
    for (let grew = root !== undefined; grew; ) {
      grew = false;
      for (const entity of entities) {
        if (found.has(entity.name)) continue;
        if ((entity.affiliations ?? []).some((p) => found.has(byName.get(p)?.name ?? ""))) {
          found.add(entity.name);
          grew = true;
        }
      }
    }
    return found;
  };
  return { entities, resolve: (name) => byName.get(name), family, errors };
}

/**
 * Validates the whole dataset: each story, its `who` names, and the entity list.
 * An entity that no entry names, directly or through an affiliation, is an error.
 */
export function validateDataset(stories: (Story & { file: string })[], entityList: unknown, biosFile?: unknown) {
  const merged = biosFile === undefined ? { list: entityList, errors: [] as string[] } : mergeBios(entityList, biosFile);
  const registry = buildRegistry(merged.list);
  const errors = [...merged.errors, ...registry.errors];
  const used = new Set<string>();
  for (const story of stories) {
    errors.push(...validateStory(story.file, story), ...validateWho(story.file, story, registry));
    for (const entry of story.entries ?? []) {
      for (const name of Array.isArray(entry?.who) ? entry.who : []) {
        const entity = registry.resolve(name);
        if (entity) used.add(entity.name);
      }
    }
  }
  errors.push(...validateBios(stories, registry));
  const reachable = new Set<string>();
  for (const name of used) {
    for (const entity of registry.entities) if (registry.family(entity.name).has(name)) reachable.add(entity.name);
  }
  for (const entity of registry.entities) {
    if (!used.has(entity.name) && !reachable.has(entity.name)) errors.push(`entities: ${entity.name} is not named by any entry`);
  }
  return { registry, errors };
}

/**
 * Joins bios.yaml into the entity list. Every entity needs a bio or a reason it has none,
 * and every name in the file must be an entity.
 */
export function mergeBios(entityList: unknown, biosFile: any): { list: unknown; errors: string[] } {
  const errors: string[] = [];
  if (!Array.isArray(entityList)) return { list: entityList, errors };
  const bios = new Map<string, { bio?: string; bioSources?: string[] }>();
  const none = new Map<string, string>();
  for (const [i, raw] of (Array.isArray(biosFile?.bios) ? biosFile.bios : []).entries()) {
    const where = `bios[${i + 1}]`;
    text(errors, where, "name", raw?.name);
    text(errors, where, "bio", raw?.bio);
    if (typeof raw?.name !== "string") continue;
    if (bios.has(raw.name) || none.has(raw.name)) errors.push(`bios: ${raw.name} appears twice`);
    bios.set(raw.name, { bio: raw.bio, bioSources: raw.bioSources });
  }
  for (const [i, raw] of (Array.isArray(biosFile?.none) ? biosFile.none : []).entries()) {
    const where = `none[${i + 1}]`;
    text(errors, where, "name", raw?.name);
    text(errors, where, "reason", raw?.reason);
    if (typeof raw?.name !== "string") continue;
    if (bios.has(raw.name) || none.has(raw.name)) errors.push(`bios: ${raw.name} appears twice`);
    none.set(raw.name, raw.reason);
  }
  const names = new Set<string>();
  const list = entityList.map((entity: any) => {
    names.add(entity?.name);
    if (entity?.bio !== undefined || entity?.bioSources !== undefined) {
      errors.push(`entities: ${entity.name} carries a bio; bios live in bios.yaml`);
    }
    const found = bios.get(entity?.name);
    if (!found && !none.has(entity?.name)) errors.push(`bios: ${entity?.name} has neither a bio nor a reason it has none`);
    return found ? { ...entity, ...found } : entity;
  });
  for (const name of [...bios.keys(), ...none.keys()]) {
    if (!names.has(name)) errors.push(`bios: "${name}" is not an entity name`);
  }
  return { list, errors };
}

/** A bio needs sources, and every source must be one an entry already cites and the archive holds. */
export function validateBios(stories: (Story & { file: string })[], registry: Registry): string[] {
  const errors: string[] = [];
  const cited = new Set<string>();
  for (const story of stories) {
    for (const entry of story.entries ?? []) for (const source of entry?.sources ?? []) cited.add(source?.url);
  }
  for (const entity of registry.entities) {
    const label = `entities: ${entity.name}`;
    if (entity.bio === undefined && entity.bioSources === undefined) continue;
    if (typeof entity.bio !== "string" || entity.bio.trim() === "") errors.push(`${label} has bioSources but no bio`);
    if (!Array.isArray(entity.bioSources) || entity.bioSources.length === 0) {
      errors.push(`${label} has a bio but no bioSources`);
      continue;
    }
    for (const url of entity.bioSources) {
      if (!cited.has(url)) errors.push(`${label}: bioSources url ${url} is not a source of any entry`);
    }
  }
  return errors;
}

/** Problems in the `who` lists of a story: every name must be a known entity, once. */
export function validateWho(file: string, story: any, registry: Registry): string[] {
  const errors: string[] = [];
  (story?.entries ?? []).forEach((e: any, i: number) => {
    const seen = new Set<string>();
    for (const name of Array.isArray(e?.who) ? e.who : []) {
      const entity = registry.resolve(name);
      if (!entity) errors.push(`${file} entry ${i + 1}: who "${name}" is not in entities.yaml`);
      else if (seen.has(entity.name)) errors.push(`${file} entry ${i + 1}: who names ${entity.name} twice`);
      else seen.add(entity.name);
    }
  });
  return errors;
}
