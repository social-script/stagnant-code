import {
  rolling5hWindows,
  byDay,
  personalVelocity,
  monthKey,
  monthBounds,
  weekKey,
  weekBounds,
  WINDOW_MS,
} from "./windows.js";

// Stagnation, reported per period — the way Claude's limits actually reset:
// a monthly indicator, weekly, and rolling 5-hour windows. Everything is in
// tokens. We don't fabricate Anthropic's private ceilings: capacity per period
// is your own proven peak 5h window × the number of windows the period offered.
// An optional --plan overlay compares against estimated token ceilings instead.

function periodStat(key, start, end, events, windows, peakWindow, firstTs, now) {
  const effStart = new Date(Math.max(+start, +firstTs));
  const effEnd = new Date(Math.min(+end, +now));
  const elapsed = Math.max(0, +effEnd - +effStart);
  const possibleWindows = elapsed / WINDOW_MS;
  const used = events.reduce((s, ev) => (ev.ts >= start && ev.ts < end ? s + ev.output : s), 0);
  const opened = windows.filter((w) => w.start >= effStart && w.start < effEnd).length;
  const idle = Math.max(0, Math.round(possibleWindows) - opened);
  const capacity = peakWindow * possibleWindows;
  const stagnant = Math.max(0, capacity - used);
  return {
    key,
    start,
    end,
    used,
    capacity,
    stagnant,
    stagnationPct: capacity ? stagnant / capacity : 0,
    possibleWindows: Math.round(possibleWindows),
    openedWindows: opened,
    idleWindows: idle,
    isCurrent: now >= start && now < end,
  };
}

function buildPeriods(events, windows, peakWindow, firstTs, now, keyFn, boundsFn) {
  const keys = [...new Set(events.map((e) => keyFn(e.ts)))].sort();
  // Ensure the current period appears even if it has no events yet.
  const curKey = keyFn(now);
  if (!keys.includes(curKey) && now >= firstTs) keys.push(curKey);
  keys.sort();
  return keys.map((k) => {
    const b = boundsFn(k);
    return periodStat(k, b.start, b.end, events, windows, peakWindow, firstTs, now);
  });
}

export function computeStagnation(events, plan) {
  if (!events.length) return { empty: true };

  const first = events[0].ts;
  const last = events[events.length - 1].ts;
  const now = new Date(Math.max(Date.now(), +last));

  const windows = rolling5hWindows(events);
  const peakWindow = windows.reduce((m, w) => Math.max(m, w.output), 0);
  const totalUsed = events.reduce((s, e) => s + e.output, 0);
  const velocity = personalVelocity(events);

  const months = buildPeriods(events, windows, peakWindow, first, now, monthKey, monthBounds);
  const weeks = buildPeriods(events, windows, peakWindow, first, now, weekKey, (k) => {
    // weekKey -> bounds: derive from the Monday of any event in that week.
    const ev = events.find((e) => weekKey(e.ts) === k);
    return weekBounds(ev ? ev.ts : now);
  });

  const currentMonth = months.find((m) => m.isCurrent) || months[months.length - 1];
  const currentWeek = weeks.find((w) => w.isCurrent) || weeks[weeks.length - 1];

  // Current + recent rolling 5h windows, each vs your proven peak.
  const recentWindows = windows.slice(-12).map((w) => ({
    start: w.start,
    output: w.output,
    capacity: peakWindow,
    stagnationPct: peakWindow ? Math.max(0, peakWindow - w.output) / peakWindow : 0,
    isOpen: now < w.end,
  }));
  // The window you're in right now (empty if you've been idle > 5h).
  const lastWindow = windows[windows.length - 1];
  const currentWindow = {
    start: lastWindow.start,
    output: now < lastWindow.end ? lastWindow.output : 0,
    capacity: peakWindow,
    isOpen: now < lastWindow.end,
    stagnationPct: peakWindow
      ? Math.max(0, peakWindow - (now < lastWindow.end ? lastWindow.output : 0)) / peakWindow
      : 1,
    minutesIdle: Math.round((+now - +last) / 60000),
  };

  // Headline indicator = how stagnant THIS MONTH is (in tokens).
  const score = Math.round((currentMonth?.stagnationPct || 0) * 100);

  const result = {
    empty: false,
    plan,
    score,
    peakWindow,
    totalUsed,
    firstTs: first,
    lastTs: last,
    now,
    current: { month: currentMonth, week: currentWeek, window: currentWindow },
    months,
    weeks,
    recentWindows,
    velocity,
  };

  // Optional estimated-plan overlay, per current period (clearly an estimate).
  if (plan && plan.overlay && currentMonth) {
    const monthsElapsed = Math.max(1, currentMonth.possibleWindows / (30 * 24 / 5));
    const monthCap = plan.weeklyOutputTokens * (30 / 7);
    const weekCap = plan.weeklyOutputTokens;
    result.planOverlay = {
      label: plan.label,
      estimated: plan.estimated,
      month: { cap: monthCap, used: currentMonth.used, stagnationPct: monthCap ? Math.max(0, monthCap - currentMonth.used) / monthCap : 0 },
      week: { cap: weekCap, used: currentWeek.used, stagnationPct: weekCap ? Math.max(0, weekCap - currentWeek.used) / weekCap : 0 },
    };
  }

  return result;
}
