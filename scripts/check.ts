import { loadStories } from "./load.ts";
import { validateStory } from "./schema.ts";

const stories = await loadStories();
const errors = stories.flatMap((story) => validateStory(story.file, story));
const entries = stories.reduce((sum, story) => sum + (story.entries?.length ?? 0), 0);

if (errors.length > 0) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(`${stories.length} stories, ${entries} entries: ok`);
