// Spaces out requests to one site, so a run never bursts. X answers a burst
// with a temporary timeout, and arXiv asks API clients for three seconds
// between calls.
//
// `Politeness` keeps one clock per host. `fetchPolitely` waits for the host's
// gap, runs the fetch, and retries a failure after a growing pause. After three
// failures in a row the host is skipped for the rest of the run, so a blocked
// site is not hammered. The caller reports a skip as a failure.

const GAPS_MS: Record<string, number> = {
  "x.com": 20_000,
  "twitter.com": 20_000,
  "arxiv.org": 4_000,
  "export.arxiv.org": 4_000,
  "api.github.com": 3_000,
};
const DEFAULT_GAP_MS = 2_500;
const RETRY_PAUSES_MS = [10_000, 45_000];
const TRIP_AFTER = 3;

export const hostOf = (url: string) => new URL(url).hostname.replace(/^www\./, "");

export function gapFor(host: string): number {
  return GAPS_MS[host] ?? DEFAULT_GAP_MS;
}

export type Clock = { now: () => number; sleep: (ms: number) => Promise<void> };

const realClock: Clock = { now: () => Date.now(), sleep: (ms) => new Promise((r) => setTimeout(r, ms)) };

export class Politeness {
  private last = new Map<string, number>();
  private strikes = new Map<string, number>();

  constructor(
    private clock: Clock = realClock,
    private jitter: () => number = Math.random,
  ) {}

  /** True once a host failed too often in this run. */
  tripped(host: string): boolean {
    return (this.strikes.get(host) ?? 0) >= TRIP_AFTER;
  }

  private async wait(host: string): Promise<void> {
    const gap = gapFor(host) * (1 + 0.3 * this.jitter());
    const due = (this.last.get(host) ?? -Infinity) + gap;
    const delay = due - this.clock.now();
    if (delay > 0) await this.clock.sleep(delay);
    this.last.set(host, this.clock.now());
  }

  /** Runs `fetch` for `url`. Returns null when it failed every try or the host is tripped. */
  async fetchPolitely<T>(url: string, fetch: () => Promise<T | null>): Promise<T | null> {
    const host = hostOf(url);
    for (let attempt = 0; attempt <= RETRY_PAUSES_MS.length; attempt++) {
      if (this.tripped(host)) return null;
      await this.wait(host);
      const got = await fetch().catch(() => null);
      if (got !== null) {
        this.strikes.set(host, 0);
        return got;
      }
      this.strikes.set(host, (this.strikes.get(host) ?? 0) + 1);
      const pause = RETRY_PAUSES_MS[attempt];
      if (pause === undefined || this.tripped(host)) break;
      await this.clock.sleep(pause);
    }
    return null;
  }
}
