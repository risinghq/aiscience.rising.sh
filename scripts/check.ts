import { existsSync } from "node:fs";
import { allSources, archivePath } from "./archive.ts";
import { loadEntities, loadStories } from "./load.ts";
import { validateDataset } from "./schema.ts";

const stories = await loadStories();
const { registry, errors } = validateDataset(stories, await loadEntities());
const entries = stories.reduce((sum, story) => sum + (story.entries?.length ?? 0), 0);

for (const source of await allSources()) {
  if (!existsSync(archivePath(source.url))) errors.push(`no archive copy for ${source.url}; run bun scripts/archive.ts`);
}

if (errors.length > 0) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(`${stories.length} stories, ${entries} entries, ${registry.entities.length} entities: ok`);
