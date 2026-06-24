// The viral loop. The current month's stagnation, in tokens, in a clean box
// people screenshot, plus a prefilled post. ANSI-free so it survives copy-paste.

function fmtTok(n) {
  n = Math.round(n);
  if (n >= 1e9) return (n / 1e9).toFixed(2) + "B";
  if (n >= 1e6) return (n / 1e6).toFixed(1) + "M";
  if (n >= 1e3) return (n / 1e3).toFixed(0) + "K";
  return String(n);
}

function bar(pct, width = 22) {
  const f = Math.max(0, Math.min(width, Math.round(pct * width)));
  return "█".repeat(f) + "░".repeat(width - f);
}

function box(lines, width = 46) {
  const top = "╭" + "─".repeat(width) + "╮";
  const bot = "╰" + "─".repeat(width) + "╯";
  const body = lines.map((l) => "│" + (" " + l).padEnd(width) + "│");
  return [top, ...body, bot].join("\n");
}

export function renderShare(s) {
  if (s.empty) return "No Claude Code usage found in ~/.claude/projects.\n";

  const m = s.current.month;
  const card = box(
    [
      "STAGNANT CODE  ·  this month",
      "",
      "      " + s.score + " / 100  stagnant",
      "   " + bar(m.stagnationPct),
      "",
      "I left " + fmtTok(m.stagnant) + " tokens of my Claude Code",
      "plan idle this month — " + s.score + "% of the",
      "capacity I'm paying for.",
      "",
      "measure yours:  npx stagnant-code",
    ].filter((l, i, a) => !(l === "" && a[i - 1] === ""))
  );

  const post =
    `My Claude Code Stagnation Score this month: ${s.score}/100.\n\n` +
    `I left ${fmtTok(m.stagnant)} tokens — ${s.score}% of the plan I pay for — ` +
    `completely idle.\n\n` +
    `Every tool shows what you USED. This shows what you wasted.\n` +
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
