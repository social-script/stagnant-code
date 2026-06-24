const C = {
  reset: "\x1b[0m",
  dim: "\x1b[2m",
  bold: "\x1b[1m",
  red: "\x1b[31m",
  yellow: "\x1b[33m",
  green: "\x1b[32m",
  cyan: "\x1b[36m",
  gray: "\x1b[90m",
};

const useColor = process.stdout.isTTY;
const c = (code, s) => (useColor ? code + s + C.reset : s);

function fmtTok(n) {
  n = Math.round(n);
  if (n >= 1e9) return (n / 1e9).toFixed(2) + "B";
  if (n >= 1e6) return (n / 1e6).toFixed(1) + "M";
  if (n >= 1e3) return (n / 1e3).toFixed(0) + "K";
  return String(n);
}

function bar(pct, width = 22) {
  const f = Math.max(0, Math.min(width, Math.round(pct * width)));
  return "█".repeat(f) + c(C.gray, "░".repeat(width - f));
}

function sev(pct) {
  if (pct >= 0.66) return C.red;
  if (pct >= 0.33) return C.yellow;
  return C.green;
}

function monthName(key) {
  const [y, m] = key.split("-").map(Number);
  return ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][m - 1] + " " + y;
}

function gauge(label, p) {
  const s = sev(p.stagnationPct);
  const pct = (p.stagnationPct * 100).toFixed(0);
  return [
    "  " + c(C.bold, label.padEnd(16)) + bar(p.stagnationPct) + "  " + c(C.bold + s, pct + "% stagnant"),
    "  " +
      " ".repeat(16) +
      c(C.gray, "used ") +
      c(C.green, fmtTok(p.used)) +
      c(C.gray, " · capacity ") +
      fmtTok(p.capacity) +
      c(C.gray, " · idle windows ") +
      c(s, p.idleWindows + "/" + p.possibleWindows),
  ];
}

export function render(s) {
  const L = [];
  L.push("");
  L.push(c(C.bold, "  ▌ STAGNANT CODE") + c(C.gray, "  — how much of your plan you're leaving idle, in tokens"));
  L.push("");

  if (s.empty) {
    L.push(c(C.yellow, "  No Claude Code usage found in ~/.claude/projects."));
    L.push("");
    return L.join("\n");
  }

  const m = s.current.month;
  const w = s.current.week;
  const win = s.current.window;

  // HEADLINE: this month + this week gauges (tokens).
  L.push(...gauge("THIS MONTH", { ...m, label: m.key }));
  L.push("");
  L.push(...gauge("THIS WEEK", w));
  L.push("");

  // Current 5h window — the live gauge.
  const wsev = sev(win.stagnationPct);
  if (win.isOpen) {
    L.push(
      "  " + c(C.bold, "THIS 5H WINDOW".padEnd(16)) + bar(win.stagnationPct) + "  " +
        c(C.bold + wsev, (win.stagnationPct * 100).toFixed(0) + "% unused") +
        c(C.gray, "  (" + fmtTok(win.output) + " / " + fmtTok(win.capacity) + ")")
    );
  } else {
    L.push(
      "  " + c(C.bold, "THIS 5H WINDOW".padEnd(16)) + c(C.red, "████████████████████░░") + "  " +
        c(C.bold + C.red, "idle now") +
        c(C.gray, "  (no activity for " + win.minutesIdle + " min — a fresh window is going to waste)")
    );
  }
  L.push("");

  // BY MONTH.
  L.push(c(C.dim, "  BY MONTH        used      capacity   stagnant"));
  for (const p of s.months) {
    const ps = sev(p.stagnationPct);
    L.push(
      "  " + monthName(p.key).padEnd(14) +
        fmtTok(p.used).padStart(7) + "   " +
        fmtTok(p.capacity).padStart(8) + "    " +
        c(ps, ((p.stagnationPct * 100).toFixed(0) + "%").padStart(4)) +
        (p.isCurrent ? c(C.dim, "  ← now") : "")
    );
  }
  L.push("");

  // BY WEEK (recent).
  L.push(c(C.dim, "  BY WEEK         used      capacity   stagnant"));
  for (const p of s.weeks.slice(-6)) {
    const ps = sev(p.stagnationPct);
    L.push(
      "  " + p.key.padEnd(14) +
        fmtTok(p.used).padStart(7) + "   " +
        fmtTok(p.capacity).padStart(8) + "    " +
        c(ps, ((p.stagnationPct * 100).toFixed(0) + "%").padStart(4)) +
        (p.isCurrent ? c(C.dim, "  ← now") : "")
    );
  }
  L.push("");

  // RECENT 5H WINDOWS.
  L.push(c(C.dim, "  RECENT 5H WINDOWS"));
  for (const r of s.recentWindows.slice(-8)) {
    const ps = sev(r.stagnationPct);
    const when = r.start.toISOString().slice(5, 16).replace("T", " ");
    L.push(
      "  " + when + "   " +
        bar(1 - r.stagnationPct, 14) + "  " +
        fmtTok(r.output).padStart(7) + c(C.gray, " / " + fmtTok(r.capacity)) +
        "   " + c(ps, ((r.stagnationPct * 100).toFixed(0) + "% idle"))
    );
  }
  L.push("");
  L.push(
    c(C.gray, "  capacity = your peak 5h window (") + fmtTok(s.peakWindow) +
      c(C.gray, " tok) × windows the period offered.")
  );

  if (s.planOverlay) {
    const o = s.planOverlay;
    L.push("");
    L.push(c(C.dim, "  PLAN OVERLAY — " + o.label + (o.estimated ? " (estimated ceiling)" : " (calibrated)")));
    L.push(
      "  this month vs est. " + fmtTok(o.month.cap) + ": " +
        c(sev(o.month.stagnationPct), (o.month.stagnationPct * 100).toFixed(0) + "% stagnant") +
        c(C.gray, "   ·   this week vs est. ") + fmtTok(o.week.cap) + ": " +
        c(sev(o.week.stagnationPct), (o.week.stagnationPct * 100).toFixed(0) + "% stagnant")
    );
    if (o.estimated) L.push(c(C.dim, "  (estimate — calibrate with --weekly <tokens>)"));
  }
  L.push("");
  L.push(c(C.gray, "  share:  ") + c(C.cyan, "npx stagnant-code --share"));
  L.push("");
  return L.join("\n");
}
