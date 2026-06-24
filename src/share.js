// The viral loop. One provocative number, in a clean box people screenshot,
// plus a prefilled post they can paste straight into X / Reddit / Slack.
// Deliberately ANSI-free so it survives copy-paste anywhere.

function fmtTok(n) {
  if (n >= 1e9) return (n / 1e9).toFixed(2) + "B";
  if (n >= 1e6) return (n / 1e6).toFixed(1) + "M";
  if (n >= 1e3) return (n / 1e3).toFixed(0) + "K";
  return String(Math.round(n));
}

function bar(pct, width = 22) {
  const filled = Math.max(0, Math.min(width, Math.round(pct * width)));
  return "█".repeat(filled) + "░".repeat(width - filled);
}

function box(lines, width = 46) {
  const top = "╭" + "─".repeat(width) + "╮";
  const bot = "╰" + "─".repeat(width) + "╯";
  const body = lines.map((l) => {
    // center-ish: pad to width with a 2-space left gutter
    const s = " " + l;
    return "│" + s.padEnd(width) + "│";
  });
  return [top, ...body, bot].join("\n");
}

export function renderShare(s) {
  if (s.empty) return "No Claude Code usage found in ~/.claude/projects.\n";

  const days = Math.round(s.peak.wastedAsPeakDays);
  const card = box([
    "STAGNANT CODE  ·  my score",
    "",
    "      " + s.score + " / 100",
    "   " + bar(s.windows.idlePct),
    "",
    "I left " + s.score + "% of my Claude Code plan",
    "idle. " + s.windows.idle + " of " + s.windows.possible + " refresh windows",
    "went completely unopened" + (days >= 1 ? " —" : "."),
    days >= 1 ? "≈ " + days + " of my best coding days, wasted." : "",
    "",
    "measure yours:  npx stagnant-code",
  ].filter((l, i, a) => !(l === "" && a[i - 1] === "")));

  const post =
    `My Claude Code Stagnation Score: ${s.score}/100.\n\n` +
    `I left ${s.score}% of the plan I pay for completely idle — ` +
    `${s.windows.idle} of ${s.windows.possible} refresh windows never opened` +
    (days >= 1 ? `, ≈ ${days} of my best coding days wasted.` : `.`) +
    `\n\nEvery tool shows what you USED. This shows what you wasted.\n` +
    `npx stagnant-code`;

  const out = [];
  out.push("");
  out.push(card);
  out.push("");
  out.push("  Screenshot the card above, or paste this:");
  out.push("  " + "─".repeat(46));
  out.push(post.split("\n").map((l) => "  " + l).join("\n"));
  out.push("  " + "─".repeat(46));
  out.push("");
  return out.join("\n");
}
