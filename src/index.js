#!/usr/bin/env node
import { scanAll } from "./scan.js";
import { resolvePlan, PLANS } from "./plans.js";
import { computeStagnation } from "./stagnation.js";
import { render } from "./report.js";
import { renderShare } from "./share.js";

function parseArgs(argv) {
  const opts = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--plan") opts.plan = argv[++i];
    else if (a === "--weekly") opts.weekly = Number(argv[++i]);
    else if (a === "--json") opts.json = true;
    else if (a === "--share") opts.share = true;
    else if (a === "--help" || a === "-h") opts.help = true;
  }
  return opts;
}

const HELP = `
stagnant — see how much of your Claude Code subscription went to waste.

Usage:
  stagnant [--plan pro|max5|max20] [--weekly <tokens>] [--json]

Options:
  --plan <id>      Which plan you pay for. Default: max20.
                   (${Object.keys(PLANS).join(", ")})
  --weekly <n>     Calibrate: your real weekly output-token ceiling.
  --share          Print a shareable Stagnation Score card + ready-to-post text.
  --json           Emit raw numbers instead of the report.
  -h, --help       Show this.

It reads your local transcripts in ~/.claude/projects — nothing leaves your machine.
`;

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    process.stdout.write(HELP);
    return;
  }
  const plan = resolvePlan(opts);
  const { events, files } = await scanAll();
  const s = computeStagnation(events, plan);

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
