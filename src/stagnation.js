import { rolling5hWindows, byWeek, byDay, personalVelocity } from "./windows.js";

const WINDOW_MS = 5 * 60 * 60 * 1000;

// The heart of the product: how much of your plan went stagnant.
//
// We refuse to fabricate Anthropic's private token limits. Instead we measure
// stagnation two honest, provable ways:
//
//   1. IDLE WINDOWS — your plan refreshes every 5 hours, around the clock.
//      That refresh is the thing you pay for. Count how many of those windows,
//      since you started, you never opened at all.
//
//   2. PEAK-RELATIVE CAPACITY — your own best 5-hour window proves what you
//      (and your plan) are capable of. If every refresh ran at your proven
//      peak, that's the capacity you were paying for. What you didn't produce
//      against your own ceiling is what went stagnant. No invented numbers —
//      just you, versus your best self.
//
// An optional --plan overlay compares against estimated plan ceilings, clearly
// labelled as estimates.

export function computeStagnation(events, plan) {
  if (!events.length) return { empty: true };

  const first = events[0].ts;
  const last = events[events.length - 1].ts;
  const span = +last - +first;

  const windows = rolling5hWindows(events);
  const possibleWindows = Math.max(1, Math.ceil(span / WINDOW_MS) + 1);
  const idleWindows = Math.max(0, possibleWindows - windows.length);

  const peakWindowOutput = windows.reduce((m, w) => Math.max(m, w.output), 0);
  const days = byDay(events);
  const peakDayOutput = days.reduce((m, d) => Math.max(m, d.output), 0);
  const velocity = personalVelocity(events);

  const totalUsed = events.reduce((s, e) => s + e.output, 0);

  // Peak-relative capacity: every refresh window at your proven best.
  const peakCapacity = peakWindowOutput * possibleWindows;
  const peakStagnant = Math.max(0, peakCapacity - totalUsed);
  const peakStagnationPct = peakCapacity ? peakStagnant / peakCapacity : 0;
  const wastedAsPeakDays = peakDayOutput ? peakStagnant / peakDayOutput : 0;

  const idlePct = possibleWindows ? idleWindows / possibleWindows : 0;

  // Per-week breakdown, peak-relative.
  const weeks = byWeek(events).sort((a, b) => a.key.localeCompare(b.key));
  const windowsPerWeek = (7 * 24) / 5; // 33.6
  const weekRows = weeks.map((w) => {
    const weekCap = peakWindowOutput * windowsPerWeek;
    const stagnant = Math.max(0, weekCap - w.output);
    return {
      key: w.key,
      used: w.output,
      cap: weekCap,
      stagnant,
      stagnationPct: weekCap ? stagnant / weekCap : 0,
      activeDays: w.activeDays,
    };
  });

  // The Stagnation Score: one number, 0–100, higher = more of your plan wasted.
  // Anchored on idle refresh windows — the cleanest provable signal.
  const score = Math.round(idlePct * 100);

  const result = {
    empty: false,
    plan,
    score,
    firstTs: first,
    lastTs: last,
    spanDays: span / 86400000,
    windows: { opened: windows.length, possible: possibleWindows, idle: idleWindows, idlePct },
    peak: {
      windowOutput: peakWindowOutput,
      dayOutput: peakDayOutput,
      capacity: peakCapacity,
      used: totalUsed,
      stagnant: peakStagnant,
      stagnationPct: peakStagnationPct,
      wastedAsPeakDays,
    },
    velocity,
    weeks: weekRows,
  };

  // Optional estimated-plan overlay (only meaningful when explicitly asked).
  if (plan && plan.overlay) {
    const weeksObserved = weeks.length;
    const cap = plan.weeklyOutputTokens * weeksObserved;
    const stagnant = Math.max(0, cap - totalUsed);
    result.planOverlay = {
      label: plan.label,
      estimated: plan.estimated,
      cap,
      used: totalUsed,
      stagnant,
      stagnationPct: cap ? stagnant / cap : 0,
    };
  }

  return result;
}
