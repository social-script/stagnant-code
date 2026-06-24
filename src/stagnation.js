import {
  rolling5hWindows,
  monthKey,
  monthBounds,
  weekKey,
  weekBounds,
  WINDOW_MS,
} from "./windows.js";

// Stagnation = tokens you used vs tokens your plan made available, per period —
// the way Claude's limits actually reset: a monthly indicator, weekly, and
// rolling 5-hour windows. Capacity for a period is your plan's per-window token
// budget × the number of 5-hour windows the period spans (your plan refreshes
// 24/7). Everything is in tokens. No idle-window bookkeeping — pure usage vs plan.

function periodStat(key, start, end, events, winBudget, firstTs, now) {
  // Only count from when we have evidence the plan was in use (clamps the first period).
  const effStart = new Date(Math.max(+start, +firstTs));
  const lenMs = Math.max(0, +end - +effStart);
  const capacity = winBudget * (lenMs / WINDOW_MS);
  const used = events.reduce((s, ev) => (ev.ts >= start && ev.ts < end ? s + ev.output : s), 0);
  const stagnant = Math.max(0, capacity - used);
  return {
    key,
    start,
    end,
    used,
    capacity,
    stagnant,
    stagnationPct: capacity ? stagnant / capacity : 0,
    isCurrent: now >= start && now < end,
  };
}

function buildPeriods(events, winBudget, firstTs, now, keyFn, boundsFn) {
  const keys = [...new Set(events.map((e) => keyFn(e.ts)))];
  const curKey = keyFn(now);
  if (!keys.includes(curKey) && now >= firstTs) keys.push(curKey);
  keys.sort();
  return keys.map((k) => {
    const b = boundsFn(k);
    return periodStat(k, b.start, b.end, events, winBudget, firstTs, now);
  });
}

export function computeStagnation(events, plan) {
  if (!events.length) return { empty: true };

  const first = events[0].ts;
  const last = events[events.length - 1].ts;
  const now = new Date(Math.max(Date.now(), +last));

  const winBudget = plan.windowOutputTokens; // plan tokens available per 5h window
  const windows = rolling5hWindows(events);
  const totalUsed = events.reduce((s, e) => s + e.output, 0);

  const months = buildPeriods(events, winBudget, first, now, monthKey, monthBounds);
  const weeks = buildPeriods(events, winBudget, first, now, weekKey, (k) => {
    const ev = events.find((e) => weekKey(e.ts) === k);
    return weekBounds(ev ? ev.ts : now);
  });

  const currentMonth = months.find((m) => m.isCurrent) || months[months.length - 1];
  const currentWeek = weeks.find((w) => w.isCurrent) || weeks[weeks.length - 1];

  // Current + recent rolling 5h windows, each vs the plan's per-window budget.
  const recentWindows = windows.slice(-12).map((w) => ({
    start: w.start,
    output: w.output,
    capacity: winBudget,
    stagnationPct: winBudget ? Math.max(0, winBudget - w.output) / winBudget : 0,
    isOpen: now < w.end,
  }));
  const lastWindow = windows[windows.length - 1];
  const winUsedNow = now < lastWindow.end ? lastWindow.output : 0;
  const currentWindow = {
    start: lastWindow.start,
    output: winUsedNow,
    capacity: winBudget,
    isOpen: now < lastWindow.end,
    stagnationPct: winBudget ? Math.max(0, winBudget - winUsedNow) / winBudget : 1,
    minutesIdle: Math.round((+now - +last) / 60000),
  };

  // Headline indicator = how much of THIS MONTH's token allotment is unused.
  const score = Math.round((currentMonth?.stagnationPct || 0) * 100);

  return {
    empty: false,
    plan,
    estimated: plan.estimated,
    score,
    winBudget,
    totalUsed,
    firstTs: first,
    lastTs: last,
    now,
    current: { month: currentMonth, week: currentWeek, window: currentWindow },
    months,
    weeks,
    recentWindows,
  };
}
