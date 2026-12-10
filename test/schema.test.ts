import { expect, test } from "bun:test";
import { validateDataset, validateStory } from "../scripts/schema.ts";

const entry = {
  date: "2026-11-20",
  title: "A claim",
  kind: "claim",
  status: "claimed",
  summary: "Someone said something.",
  who: ["Someone"],
  sources: [{ url: "https://example.org/a", outlet: "Example", role: "press", checked: "read" }],
};
const story = { title: "Story", fields: ["math"], summary: "A storyline.", entries: [entry] };

test("a complete story is valid", () => {
  expect(validateStory("s.yaml", story)).toEqual([]);
});

test("an entry without a source is rejected", () => {
  const bad = { ...story, entries: [{ ...entry, sources: [] }] };
  expect(validateStory("s.yaml", bad)).toContain("s.yaml entry 1: an entry needs at least one source");
});

test("a status outside the vocabulary is rejected", () => {
  const bad = { ...story, entries: [{ ...entry, status: "proved" }] };
  expect(validateStory("s.yaml", bad).join("\n")).toContain("status must be one of");
});

test("an entry may omit status", () => {
  const { status: _status, ...noStatus } = entry;
  expect(validateStory("s.yaml", { ...story, entries: [noStatus] })).toEqual([]);
});

test("a summary paragraph over 90 words is rejected", () => {
  const long = Array(91).fill("word").join(" ");
  const bad = { ...story, entries: [{ ...entry, summary: long }] };
  expect(validateStory("s.yaml", bad).join("\n")).toContain("max 90");
});

test("a multi-paragraph summary within 90 words per paragraph passes", () => {
  const p1 = Array(50).fill("word").join(" ");
  const p2 = Array(50).fill("word").join(" ");
  const good = { ...story, entries: [{ ...entry, summary: `${p1}\n\n${p2}` }] };
  expect(validateStory("s.yaml", good)).toEqual([]);
});

test("entries must run oldest first", () => {
  const bad = { ...story, entries: [entry, { ...entry, date: "2026-01" }] };
  expect(validateStory("s.yaml", bad).join("\n")).toContain("oldest first");
});

const entities = [
  { name: "Google", kind: "org" },
  { name: "Google DeepMind", kind: "org", aliases: ["DeepMind"], affiliations: ["Google"] },
  { name: "Demis Hassabis", kind: "person", affiliations: ["Google DeepMind"] },
];
const named = (who: string[]) => [{ ...story, file: "s.yaml", entries: [{ ...entry, who }] }];

test("a who name resolves through an alias, and affiliations make a parent used", () => {
  expect(validateDataset(named(["DeepMind", "Demis Hassabis"]), entities).errors).toEqual([]);
  expect(validateDataset(named(["Demis Hassabis"]), entities).errors).toEqual([]);
});

test("an unknown who name is rejected", () => {
  expect(validateDataset(named(["Deep Mind"]), entities).errors).toContain('s.yaml entry 1: who "Deep Mind" is not in entities.yaml');
});

test("one entity named twice in an entry is rejected", () => {
  const errors = validateDataset(named(["DeepMind", "Google DeepMind", "Demis Hassabis"]), entities).errors;
  expect(errors).toContain("s.yaml entry 1: who names Google DeepMind twice");
});

test("a bio needs sources, and each source must be cited by an entry", () => {
  const withBio = (extra: object) => [{ name: "Demis Hassabis", kind: "person", ...extra }];
  const errors = (extra: object) => validateDataset(named(["Demis Hassabis"]), withBio(extra)).errors;
  expect(errors({ bio: "A person.", bioSources: ["https://example.org/a"] })).toEqual([]);
  expect(errors({ bio: "A person." })).toEqual(["entities: Demis Hassabis has a bio but no bioSources"]);
  expect(errors({ bioSources: ["https://example.org/a"] })).toEqual(["entities: Demis Hassabis has bioSources but no bio"]);
  expect(errors({ bio: "A person.", bioSources: ["https://example.org/x"] })).toEqual([
    "entities: Demis Hassabis: bioSources url https://example.org/x is not a source of any entry",
  ]);
});

test("bios.yaml gives every entity a bio or a reason, and names only entities", () => {
  const list = [{ name: "Demis Hassabis", kind: "person" }];
  const merge = (file: object) => validateDataset(named(["Demis Hassabis"]), list, file);
  const bio = { name: "Demis Hassabis", bio: "A person.", bioSources: ["https://example.org/a"] };
  const merged = merge({ bios: [bio] });
  expect(merged.errors).toEqual([]);
  expect(merged.registry.resolve("Demis Hassabis")?.bio).toBe("A person.");
  expect(merge({ none: [{ name: "Demis Hassabis", reason: "One mention." }] }).errors).toEqual([]);
  expect(merge({}).errors).toEqual(["bios: Demis Hassabis has neither a bio nor a reason it has none"]);
  expect(merge({ bios: [bio], none: [{ name: "Demis Hassabis", reason: "x" }] }).errors).toEqual(["bios: Demis Hassabis appears twice"]);
  expect(merge({ bios: [bio, { ...bio, name: "Ghost" }] }).errors).toEqual(['bios: "Ghost" is not an entity name']);
});

test("an entity no entry names is rejected", () => {
  const errors = validateDataset(named(["Demis Hassabis"]), [...entities, { name: "Nobody", kind: "person" }]).errors;
  expect(errors).toEqual(["entities: Nobody is not named by any entry"]);
});

test("a dangling affiliation and a reused alias are rejected", () => {
  const bad = [...entities, { name: "Ada", kind: "person", aliases: ["DeepMind"], affiliations: ["Nowhere"] }];
  const errors = validateDataset(named(["Ada"]), bad).errors.join("\n");
  expect(errors).toContain('"DeepMind" names both Google DeepMind and Ada');
  expect(errors).toContain('Ada is affiliated to unknown "Nowhere"');
});

test("every story file in data/ passes", async () => {
  const proc = Bun.spawn(["bun", "scripts/check.ts"], { cwd: import.meta.dir + "/..", stderr: "pipe", stdout: "pipe" });
  expect(await proc.exited).toBe(0);
});
