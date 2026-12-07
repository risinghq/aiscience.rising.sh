import { expect, test } from "bun:test";
import { join } from "node:path";
import { loadStories } from "../scripts/load.ts";

const root = join(import.meta.dir, "..");

test("the build writes a page per story, readable without JavaScript", async () => {
  const run = Bun.spawnSync(["bun", "scripts/build.ts"], { cwd: root });
  expect(run.exitCode).toBe(0);

  const stories = await loadStories();
  const home = await Bun.file(join(root, "dist", "index.html")).text();
  for (const story of stories) {
    expect(home).toContain(`href="/stories/${story.slug}/"`);
    const page = await Bun.file(join(root, "dist", "stories", story.slug, "index.html")).text();
    for (const entry of story.entries) expect(page).toContain(entry.sources[0].url);
  }

  const data = JSON.parse(await Bun.file(join(root, "dist", "data.json")).text());
  expect(data).toHaveLength(stories.length);
  expect(await Bun.file(join(root, "dist", "feed.xml")).text()).toContain("<feed");
});
