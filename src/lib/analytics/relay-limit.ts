/**
 * A per-visitor limit on /bff/signal (the consultant's review, 2026-11-30: relay rate
 * limiting): at most LIMIT events a minute from one IP address; the rest are dropped
 * quietly (the browser's Pixel has sent them anyway). Kept in this server's memory, which
 * is enough for one shop server; forgotten addresses are pruned as it goes.
 */

export const RELAY_LIMIT = 60;
export const RELAY_WINDOW_MS = 60_000;
const MAX_TRACKED = 10_000;

const seen = new Map<string, { start: number; count: number }>();

/** True when this visitor may relay one more event now. */
export function allowRelay(ip: string | null, nowMs: number): boolean {
  const key = ip ?? "unknown";
  const entry = seen.get(key);
  if (!entry || nowMs - entry.start >= RELAY_WINDOW_MS) {
    if (seen.size >= MAX_TRACKED)
      for (const [k, v] of seen) if (nowMs - v.start >= RELAY_WINDOW_MS) seen.delete(k);
    if (seen.size >= MAX_TRACKED) return false;
    seen.set(key, { start: nowMs, count: 1 });
    return true;
  }
  if (entry.count >= RELAY_LIMIT) return false;
  entry.count += 1;
  return true;
}

/** Tests only. */
export function resetRelayLimitForTests(): void {
  seen.clear();
}
