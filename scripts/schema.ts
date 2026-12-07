export const FIELDS = ["math", "physics", "chemistry", "materials", "biology", "astronomy", "earth", "cross-field"] as const;
export const KINDS = ["claim", "result", "release", "tool", "critique", "policy", "dispute", "correction"] as const;
export const STATUSES = ["claimed", "confirmed", "disputed", "retracted", "ongoing", "unclear"] as const;
export const ROLES = ["primary", "press", "social"] as const;
export const CHECKED = ["read", "partial"] as const;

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
  status: (typeof STATUSES)[number];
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
    oneOf(errors, where, "kind", e?.kind, KINDS);
    oneOf(errors, where, "status", e?.status, STATUSES);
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
