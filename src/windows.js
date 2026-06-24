// Bucket usage events the way Claude Code actually meters: rolling 5-hour
// windows that open on your first message and close 5h later, plus calendar
// weeks. We also derive YOUR personal velocity so waste can be expressed in
// units of your own work, not arbitrary token counts.

const WINDOW_MS = 5 * 60 * 60 * 1000;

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

function weekKey(d) {
  // ISO-ish week bucket: year + week number, Monday-based.
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = (t.getUTCDay() + 6) % 7;
  t.setUTCDate(t.getUTCDate() - day + 3);
  const firstThu = new Date(Date.UTC(t.getUTCFullYear(), 0, 4));
  const week = 1 + Math.round(((t - firstThu) / 86400000 - 3 + ((firstThu.getUTCDay() + 6) % 7)) / 7);
  return `${t.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

export function byWeek(events) {
  const map = new Map();
  for (const ev of events) {
    const k = weekKey(ev.ts);
    const w = map.get(k) || { key: k, output: 0, events: 0, activeDays: new Set() };
    w.output += ev.output;
    w.events += 1;
    w.activeDays.add(ev.ts.toISOString().slice(0, 10));
    map.set(k, w);
  }
  return [...map.values()].map((w) => ({ ...w, activeDays: w.activeDays.size }));
}

export function byDay(events) {
  const map = new Map();
  for (const ev of events) {
    const k = ev.ts.toISOString().slice(0, 10);
    const v = map.get(k) || 0;
    map.set(k, v + ev.output);
  }
  return [...map.entries()].map(([day, output]) => ({ day, output })).sort((a, b) => a.day.localeCompare(b.day));
}

// Your personal coding velocity: the median output tokens on a day you actually
// worked. This is what "one day of your real coding" means — for you, not an
// abstract benchmark. Median resists your monster days skewing it.
export function personalVelocity(events) {
  const days = byDay(events).map((d) => d.output).filter((x) => x > 0).sort((a, b) => a - b);
  if (!days.length) return { perActiveDay: 0, activeDays: 0, peakDay: 0 };
  const mid = Math.floor(days.length / 2);
  const median = days.length % 2 ? days[mid] : Math.round((days[mid - 1] + days[mid]) / 2);
  return { perActiveDay: median, activeDays: days.length, peakDay: days[days.length - 1] };
}
