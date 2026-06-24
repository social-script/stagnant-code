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
  if (n >= 1e9) return (n / 1e9).toFixed(2) + "B";
  if (n >= 1e6) return (n / 1e6).toFixed(1) + "M";
  if (n >= 1e3) return (n / 1e3).toFixed(0) + "K";
  return String(Math.round(n));
}

function bar(pct, width = 28) {
  const filled = Math.max(0, Math.min(width, Math.round(pct * width)));
  return "█".repeat(filled) + c(C.gray, "░".repeat(width - filled));
}

function severity(pct) {
  if (pct >= 0.66) return C.red;
  if (pct >= 0.33) return C.yellow;
  return C.green;
}

export function render(s) {
  const L = [];
  L.push("");
  L.push(c(C.bold, "  ▌ STAGNANT CODE") + c(C.gray, "  — the part of your plan that never shipped"));
  L.push("");

  if (s.empty) {
    L.push(c(C.yellow, "  No Claude Code usage found in ~/.claude/projects."));
    L.push("");
    return L.join("\n");
  }

  const w = s.windows;
  const p = s.peak;
  const sev = severity(w.idlePct);

  // HEADLINE — idle refresh windows. The cleanest, most provable number.
  L.push(
    "  " + c(sev, bar(w.idlePct)) + "  " + c(C.bold + sev, (w.idlePct * 100).toFixed(0) + "% of your plan sat idle") +
      c(C.gray, "   Stagnation Score ") + c(C.bold + sev, s.score + "/100")
  );
  L.push("");
  L.push(
    c(C.bold, "  " + w.idle + " of " + w.possible + " refresh windows went unopened.") +
      c(C.gray, "  Your plan refilled every 5h, around the clock — you")
  );
  L.push(c(C.gray, "  showed up for " + w.opened + " of them."));
  L.push("");

  // PEAK-RELATIVE — what you could have built at your own proven pace.
  const psev = severity(p.stagnationPct);
  L.push(c(C.dim, "  AT YOUR OWN PROVEN PEAK"));
  L.push(
    "  " +
      c(C.gray, "your best 5h window produced ") +
      c(C.bold, fmtTok(p.windowOutput)) +
      c(C.gray, " tokens of work.")
  );
  L.push(
    "  " +
      c(C.gray, "if every refresh ran that hot, your plan had room for ") +
      c(C.bold, fmtTok(p.capacity)) +
      c(C.gray, ".")
  );
  L.push("  " + c(C.gray, "you produced ") + c(C.green, fmtTok(p.used)) + c(C.gray, "  ·  stagnant ") + c(psev, fmtTok(p.stagnant)));
  if (p.wastedAsPeakDays >= 1) {
    L.push("");
    L.push(
      c(C.cyan, "  ≈ " + Math.round(p.wastedAsPeakDays) + " of your best coding days") +
        c(C.gray, " of capacity, left stagnant.")
    );
  }
  L.push("");

  // Per-week breakdown.
  L.push(c(C.dim, "  WEEK        produced     stagnant     idle"));
  for (const wk of s.weeks) {
    const wsev = severity(wk.stagnationPct);
    L.push(
      "  " +
        wk.key.padEnd(10) +
        "  " +
        fmtTok(wk.used).padStart(8) +
        "    " +
        c(wsev, fmtTok(wk.stagnant).padStart(8)) +
        "     " +
        c(wsev, (wk.stagnationPct * 100).toFixed(0) + "%")
    );
  }
  L.push("");

  L.push(
    c(C.gray, "  your velocity: ") +
      fmtTok(s.velocity.perActiveDay) +
      c(C.gray, " tok/active-day (median)  ·  peak day ") +
      fmtTok(p.dayOutput) +
      c(C.gray, "  ·  " + s.velocity.activeDays + " active days in " + Math.round(s.spanDays) + "d")
  );

  // Optional estimated-plan overlay.
  if (s.planOverlay) {
    const o = s.planOverlay;
    L.push("");
    L.push(c(C.dim, "  PLAN OVERLAY — " + o.label + (o.estimated ? " (estimated ceiling)" : " (calibrated)")));
    L.push(
      "  " +
        c(C.gray, "vs estimated capacity ") +
        fmtTok(o.cap) +
        c(C.gray, ": ") +
        c(severity(o.stagnationPct), (o.stagnationPct * 100).toFixed(0) + "% stagnant")
    );
    if (o.estimated) L.push(c(C.dim, "  (estimate — calibrate with --weekly <tokens> for your real ceiling)"));
  }
  L.push("");
  L.push(c(C.gray, "  share your score:  ") + c(C.cyan, "npx stagnant-code --share"));
  L.push("");
  return L.join("\n");
}
