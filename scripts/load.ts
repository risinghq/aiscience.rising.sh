import { readdir } from "node:fs/promises";
import { join } from "node:path";
import type { Story } from "./schema.ts";

export type LoadedStory = Story & { slug: string; file: string };

const dir = join(import.meta.dir, "..", "data", "stories");

export async function loadEntities(): Promise<unknown> {
  return Bun.YAML.parse(await Bun.file(join(import.meta.dir, "..", "data", "entities.yaml")).text());
}

export async function loadBios(): Promise<unknown> {
  return Bun.YAML.parse(await Bun.file(join(import.meta.dir, "..", "data", "bios.yaml")).text());
}

export async function loadGlossary(): Promise<unknown> {
  return Bun.YAML.parse(await Bun.file(join(import.meta.dir, "..", "data", "glossary.yaml")).text());
}

export async function loadStories(): Promise<LoadedStory[]> {
  const files = (await readdir(dir)).filter((f) => f.endsWith(".yaml")).sort();
  return Promise.all(
    files.map(async (file) => {
      const story = Bun.YAML.parse(await Bun.file(join(dir, file)).text()) as Story;
      return { ...story, slug: file.replace(/\.yaml$/, ""), file };
    }),
  );
}
