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
  return [
    "  " + c(C.bold, label.padEnd(16)) + bar(p.stagnationPct) + "  " +
      c(C.bold + s, (p.stagnationPct * 100).toFixed(0) + "% stagnant"),
    "  " + " ".repeat(16) +
      c(C.gray, "used ") + c(C.green, fmtTok(p.used)) +
      c(C.gray, " · plan ") + fmtTok(p.capacity) +
      c(C.gray, " · stagnant ") + c(s, fmtTok(p.stagnant)),
  ];
}

function periodRows(periods, label, fmtKey) {
  const L = [c(C.dim, "  " + label.padEnd(14) + " used       plan      stagnant")];
  for (const p of periods) {
    const ps = sev(p.stagnationPct);
    L.push(
      "  " + fmtKey(p.key).padEnd(14) +
        fmtTok(p.used).padStart(7) + "   " +
        fmtTok(p.capacity).padStart(7) + "   " +
        c(ps, ((p.stagnationPct * 100).toFixed(0) + "%").padStart(4)) +
        c(ps, "  " + fmtTok(p.stagnant)) +
        (p.isCurrent ? c(C.dim, " ← now") : "")
    );
  }
  return L;
}

export function render(s) {
  const L = [];
  L.push("");
  L.push(c(C.bold, "  ▌ STAGNANT CODE") + c(C.gray, "  — tokens of your plan you're leaving unused"));
  L.push("");

  if (s.empty) {
    L.push(c(C.yellow, "  No Claude Code usage found in ~/.claude/projects."));
    L.push("");
    return L.join("\n");
  }

  const m = s.current.month;
  const w = s.current.week;
  const win = s.current.window;

  // HEADLINE: this month + this week (tokens vs plan).
  L.push(...gauge("THIS MONTH", m));
  L.push("");
  L.push(...gauge("THIS WEEK", w));
  L.push("");

  // Current 5h window — live gauge.
  const wsev = sev(win.stagnationPct);
  if (win.isOpen) {
    L.push(
      "  " + c(C.bold, "THIS 5H WINDOW".padEnd(16)) + bar(win.stagnationPct) + "  " +
        c(C.bold + wsev, (win.stagnationPct * 100).toFixed(0) + "% unused") +
        c(C.gray, "  (" + fmtTok(win.output) + " / " + fmtTok(win.capacity) + ")")
    );
  } else {
    L.push(
      "  " + c(C.bold, "THIS 5H WINDOW".padEnd(16)) + c(C.red, "██████████████████████") + "  " +
        c(C.bold + C.red, "100% unused") +
        c(C.gray, "  (idle " + win.minutesIdle + " min — a fresh " + fmtTok(win.capacity) + " going to waste)")
    );
  }
  L.push("");

  L.push(...periodRows(s.months, "BY MONTH", monthName));
  L.push("");
  L.push(...periodRows(s.weeks.slice(-6), "BY WEEK", (k) => k));
  L.push("");

  // RECENT 5H WINDOWS.
  L.push(c(C.dim, "  RECENT 5H WINDOWS"));
  for (const r of s.recentWindows.slice(-8)) {
    const ps = sev(r.stagnationPct);
    const when = r.start.toISOString().slice(5, 16).replace("T", " ");
    L.push(
      "  " + when + "   " + bar(1 - r.stagnationPct, 14) + "  " +
        fmtTok(r.output).padStart(7) + c(C.gray, " / " + fmtTok(r.capacity)) +
        "   " + c(ps, ((r.stagnationPct * 100).toFixed(0) + "% unused"))
    );
  }
  L.push("");

  // Plan basis + calibration.
  L.push(
    c(C.gray, "  plan: ") + c(C.bold, s.plan.label) +
      c(C.gray, "  ·  ") + fmtTok(s.plan.weeklyOutputTokens) + c(C.gray, " output tok/week")
  );
  if (s.estimated) {
    L.push(c(C.dim, "  ↑ estimated ceiling — set your real limit with  --weekly <tokens>  (or --plan pro|max5|max20)"));
  }
  L.push("");
  L.push(c(C.gray, "  share:  ") + c(C.cyan, "npx stagnant-code --share"));
  L.push("");
  return L.join("\n");
}
