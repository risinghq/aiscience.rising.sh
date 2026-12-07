import { expect, test } from "bun:test";
import { validateStory } from "../scripts/schema.ts";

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

test("entries must run oldest first", () => {
  const bad = { ...story, entries: [entry, { ...entry, date: "2026-01" }] };
  expect(validateStory("s.yaml", bad).join("\n")).toContain("oldest first");
});

test("every story file in data/ passes", async () => {
  const proc = Bun.spawn(["bun", "scripts/check.ts"], { cwd: import.meta.dir + "/..", stderr: "pipe", stdout: "pipe" });
  expect(await proc.exited).toBe(0);
});
