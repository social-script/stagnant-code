// A compact one-line indicator for the Claude Code status line — your live
// Stagnation Score, always in view while you code. The point of the product,
// made ambient: a constant, gentle "you're wasting 68% of this" nudge.

const A = {
  reset: "\x1b[0m",
  dim: "\x1b[2m",
  red: "\x1b[31m",
  yellow: "\x1b[33m",
  green: "\x1b[32m",
  gray: "\x1b[90m",
};

function sevColor(score) {
  if (score >= 66) return A.red;
  if (score >= 33) return A.yellow;
  return A.green;
}

function miniBar(pct, width = 8) {
  const filled = Math.max(0, Math.min(width, Math.round(pct * width)));
  return "█".repeat(filled) + "░".repeat(width - filled);
}

// `snap` is the cached summary: { score, idle, possible, wastedDays }.
export function renderStatusline(snap, { color = true } = {}) {
  if (!snap || snap.empty) return "▌ stagnant — no usage yet";
  const c = (code, s) => (color ? code + s + A.reset : s);
  const sc = sevColor(snap.score);
  const parts = [
    c(A.gray, "▌"),
    c(sc, miniBar(snap.score / 100)),
    c(sc, snap.score + "/100"),
    c(A.gray, "stagnant"),
    c(A.dim, "·"),
    c(A.gray, snap.idle + " idle windows"),
  ];
  if (snap.stagnantTokens) {
    parts.push(c(A.dim, "·"), c(A.gray, snap.stagnantTokens + " idle"));
  }
  return parts.join(" ");
}

function fmtTok(n) {
  n = Math.round(n);
  if (n >= 1e9) return (n / 1e9).toFixed(2) + "B";
  if (n >= 1e6) return (n / 1e6).toFixed(1) + "M";
  if (n >= 1e3) return (n / 1e3).toFixed(0) + "K";
  return String(n);
}

// Distil a full stagnation result down to the small object we cache + render.
// The status-line indicator tracks the CURRENT MONTH (in tokens).
export function toSnap(s) {
  if (s.empty) return { empty: true };
  const m = s.current.month;
  return {
    empty: false,
    score: s.score, // = this month's stagnation %
    period: m.key,
    idle: m.idleWindows,
    possible: m.possibleWindows,
    stagnantTokens: fmtTok(m.stagnant),
  };
}
