// Bucket usage events the way Claude Code actually meters: rolling 5-hour
// windows, calendar weeks, and calendar months — so stagnation is reported per
// period (this month / this week / recent windows), not as one all-time blob.

export const WINDOW_MS = 5 * 60 * 60 * 1000;

export function rolling5hWindows(events) {
  const windows = [];
  let cur = null;
  for (const ev of events) {
    if (!cur || ev.ts - cur.start >= WINDOW_MS) {
      cur = { start: ev.ts, end: new Date(+ev.ts + WINDOW_MS), output: 0, events: 0 };
      windows.push(cur);
    }
    cur.output += ev.output;
    cur.events += 1;
  }
  return windows;
}

// --- period keys + bounds (UTC, so a run is reproducible regardless of TZ) ---

export function monthKey(d) {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function monthBounds(key) {
  const [y, m] = key.split("-").map(Number);
  return { start: new Date(Date.UTC(y, m - 1, 1)), end: new Date(Date.UTC(y, m, 1)) };
}

export function weekKey(d) {
  // ISO week: year + week number, Monday-based.
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = (t.getUTCDay() + 6) % 7;
  t.setUTCDate(t.getUTCDate() - day + 3);
  const firstThu = new Date(Date.UTC(t.getUTCFullYear(), 0, 4));
  const week = 1 + Math.round(((t - firstThu) / 86400000 - 3 + ((firstThu.getUTCDay() + 6) % 7)) / 7);
  return `${t.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

export function weekBounds(d) {
  // Monday 00:00 UTC of the week containing d, to the following Monday.
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = (t.getUTCDay() + 6) % 7; // 0 = Monday
  const start = new Date(+t - day * 86400000);
  return { start, end: new Date(+start + 7 * 86400000) };
}

export function byDay(events) {
  const map = new Map();
  for (const ev of events) {
    const k = ev.ts.toISOString().slice(0, 10);
    map.set(k, (map.get(k) || 0) + ev.output);
  }
  return [...map.entries()].map(([day, output]) => ({ day, output })).sort((a, b) => a.day.localeCompare(b.day));
}

export function personalVelocity(events) {
  const days = byDay(events).map((d) => d.output).filter((x) => x > 0).sort((a, b) => a - b);
  if (!days.length) return { perActiveDay: 0, activeDays: 0, peakDay: 0 };
  const mid = Math.floor(days.length / 2);
  const median = days.length % 2 ? days[mid] : Math.round((days[mid - 1] + days[mid]) / 2);
  return { perActiveDay: median, activeDays: days.length, peakDay: days[days.length - 1] };
}
