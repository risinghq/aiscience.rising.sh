import { expect, test } from "bun:test";
import { Politeness, gapFor } from "../scripts/polite.ts";

function fakeClock() {
  let t = 0;
  const sleeps: number[] = [];
  return {
    sleeps,
    clock: { now: () => t, sleep: async (ms: number) => { sleeps.push(ms); t += ms; } },
  };
}

test("two requests to X are at least its gap apart", async () => {
  const { clock } = fakeClock();
  const times: number[] = [];
  const p = new Politeness(clock, () => 0);
  for (const id of [1, 2, 3]) await p.fetchPolitely(`https://x.com/a/status/${id}`, async () => (times.push(clock.now()), "ok"));
  expect(times[1]! - times[0]!).toBeGreaterThanOrEqual(gapFor("x.com"));
  expect(times[2]! - times[1]!).toBeGreaterThanOrEqual(gapFor("x.com"));
});

test("a different host does not wait for X's gap", async () => {
  const { clock } = fakeClock();
  const p = new Politeness(clock, () => 0);
  await p.fetchPolitely("https://x.com/a/status/1", async () => "ok");
  const before = clock.now();
  await p.fetchPolitely("https://openai.com/index/a", async () => "ok");
  expect(clock.now() - before).toBeLessThan(gapFor("x.com"));
});

test("a failing host is retried with pauses, then skipped", async () => {
  const { clock, sleeps } = fakeClock();
  const p = new Politeness(clock, () => 0);
  let calls = 0;
  const fail = async () => (calls++, null);
  expect(await p.fetchPolitely("https://x.com/a/status/1", fail)).toBeNull();
  expect(calls).toBe(3);
  expect(sleeps).toContain(10_000);
  expect(sleeps).toContain(45_000);
  expect(p.tripped("x.com")).toBe(true);
  expect(await p.fetchPolitely("https://x.com/a/status/2", fail)).toBeNull();
  expect(calls).toBe(3);
});

test("a success resets the failure count", async () => {
  const { clock } = fakeClock();
  const p = new Politeness(clock, () => 0);
  let n = 0;
  const flaky = async () => (++n % 2 === 0 ? "ok" : null);
  expect(await p.fetchPolitely("https://openai.com/a", flaky)).toBe("ok");
  expect(p.tripped("openai.com")).toBe(false);
});
