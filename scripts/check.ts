import { readdir } from "node:fs/promises";
import { join } from "node:path";
import { validateStory } from "./schema.ts";

const dir = join(import.meta.dir, "..", "data", "stories");
const files = (await readdir(dir)).filter((f) => f.endsWith(".yaml")).sort();
const errors: string[] = [];
let entries = 0;

for (const file of files) {
  const story = Bun.YAML.parse(await Bun.file(join(dir, file)).text()) as any;
  errors.push(...validateStory(file, story));
  entries += story?.entries?.length ?? 0;
}

if (errors.length > 0) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(`${files.length} stories, ${entries} entries: ok`);
