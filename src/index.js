#!/usr/bin/env node
import { scanAll } from "./scan.js";
import { resolvePlan, PLANS } from "./plans.js";
import { computeStagnation } from "./stagnation.js";
import { render } from "./report.js";
import { renderShare } from "./share.js";
import { renderStatusline, toSnap } from "./statusline.js";
import { readCache, writeCache, isFresh } from "./cache.js";
import { installStatusline } from "./install.js";

function parseArgs(argv) {
  const opts = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--plan") opts.plan = argv[++i];
    else if (a === "--weekly") opts.weekly = Number(argv[++i]);
    else if (a === "--json") opts.json = true;
    else if (a === "--share") opts.share = true;
    else if (a === "--statusline") opts.statusline = true;
    else if (a === "--no-color") opts.noColor = true;
    else if (a === "install-statusline") opts.installStatusline = true;
    else if (a === "--help" || a === "-h") opts.help = true;
  }
  return opts;
}

const HELP = `
stagnant — see how much of your Claude Code subscription went to waste.

Usage:
  stagnant [--plan pro|max5|max20] [--weekly <tokens>] [--share] [--json]
  stagnant --statusline            Compact one-line score (for status bars)
  stagnant install-statusline      Add the live score to your Claude Code status line

Options:
  --plan <id>      Which plan you pay for. Default: max20.
                   (${Object.keys(PLANS).join(", ")})
  --weekly <n>     Calibrate: your real weekly output-token ceiling.
  --share          Print a shareable Stagnation Score card + ready-to-post text.
  --statusline     Print one compact line (cached; safe to call constantly).
  --no-color       Disable ANSI color.
  --json           Emit raw numbers instead of the report.
  -h, --help       Show this.

It reads your local transcripts in ~/.claude/projects — nothing leaves your machine.
`;

// Compute a fresh snapshot and refresh the cache. Used by --statusline on a
// cold/stale cache and as the source of truth elsewhere.
async function freshSnap(plan) {
  const { events } = await scanAll();
  const s = computeStagnation(events, plan);
  const snap = toSnap(s);
  writeCache({ ...snap, computedAt: new Date().toISOString() });
  return snap;
}

async function runStatusline(plan, opts) {
  // Fast path: a fresh cache renders instantly without touching the disk-heavy scan.
  let cache = readCache();
  if (!isFresh(cache)) {
    try {
      cache = await freshSnap(plan);
    } catch {
      // On any failure, fall back to whatever (stale) cache we have, or nothing.
    }
  }
  process.stdout.write(renderStatusline(cache, { color: !opts.noColor }));
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    process.stdout.write(HELP);
    return;
  }
  const plan = resolvePlan(opts);

  if (opts.installStatusline) {
    process.stdout.write(installStatusline() + "\n");
    return;
  }
  if (opts.statusline) {
    await runStatusline(plan, opts);
    return;
  }

  const { events, files } = await scanAll();
  const s = computeStagnation(events, plan);
  // Keep the status-line cache warm whenever the full report runs.
  writeCache({ ...toSnap(s), computedAt: new Date().toISOString() });

  if (opts.json) {
    process.stdout.write(
      JSON.stringify({ files, eventCount: events.length, ...s }, (k, v) => (v instanceof Set ? [...v] : v), 2) + "\n"
    );
    return;
  }
  if (opts.share) {
    process.stdout.write(renderShare(s) + "\n");
    return;
  }
  process.stdout.write(render(s) + "\n");
}

main().catch((e) => {
  console.error("stagnant: " + (e && e.stack ? e.stack : e));
  process.exit(1);
});
