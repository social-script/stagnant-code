import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";

// The status line renders many times a minute — rescanning every transcript
// each time would be absurd. We cache the computed score and only recompute
// when the cache is older than TTL. Recompute is ~1s; cache reads are instant.

const CACHE_PATH = join(homedir(), ".stagnant-cache.json");
const DEFAULT_TTL_MS = 10 * 60 * 1000; // 10 minutes

export function readCache() {
  try {
    return JSON.parse(readFileSync(CACHE_PATH, "utf8"));
  } catch {
    return null;
  }
}

export function writeCache(data) {
  try {
    writeFileSync(CACHE_PATH, JSON.stringify(data));
  } catch {
    /* best-effort; a stale or missing cache just triggers a recompute */
  }
}

export function isFresh(cache, ttl = DEFAULT_TTL_MS) {
  if (!cache || !cache.computedAt) return false;
  return Date.now() - new Date(cache.computedAt).getTime() < ttl;
}

export { CACHE_PATH };
