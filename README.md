# Stagnant Code

**Every other tool shows what you spent. This shows what you wasted.**

You pay a flat monthly fee for Claude Code. That fee buys *capacity* — a budget
that refreshes every five hours, around the clock, whether you use it or not.
Most of the time, most of it evaporates unused. That unused capacity is your
**stagnant code**: the work your subscription was ready to do, and didn't.

Usage dashboards make you feel productive ("look how much you used!"). Stagnant
Code does the opposite — it shows you the gap between what you paid for and what
you actually pulled out of it.

It reports per period — the way Claude's limits actually reset: a monthly
indicator, weekly, and rolling 5-hour windows. Everything is **tokens used vs
your plan's token allotment** — nothing else.

```
  ▌ STAGNANT CODE  — tokens of your plan you're leaving unused

  THIS MONTH      ███████████████████░░░  88% stagnant
                  used 14.8M · plan 128.6M · stagnant 113.7M

  THIS WEEK       ███████████████████░░░  86% stagnant
                  used 4.1M · plan 30.0M · stagnant 25.9M

  THIS 5H WINDOW  ██░░░░░░░░░░░░░░░░░░░░  9% unused  (816K / 893K)

  BY MONTH       used       plan      stagnant
  May 2026         5.8M     93.0M    94%  87.1M
  Jun 2026        14.8M    128.6M    88%  113.7M ← now

  plan: Max 20x ($200/mo) · 30M output tok/week  (estimate — calibrate with --weekly)
```

## Quick start

```bash
node src/index.js
```

Nothing leaves your machine — it reads your local transcripts in
`~/.claude/projects`.

```bash
stagnant                       # honest, self-referential report (default)
stagnant --share               # shareable Stagnation Score card + ready-to-post text
stagnant --plan max20          # overlay an estimated plan ceiling
stagnant --weekly 60000000     # calibrate against your real weekly ceiling
stagnant --json                # raw numbers for dashboards
```

## Live status-line widget

Put your Stagnation Score in front of you while you code — right in the Claude
Code status line:

```bash
stagnant install-statusline
```

That adds one line to `~/.claude/settings.json` (backing up whatever was there),
and from then on every session shows:

```
▌ ███████░ 88/100 stagnant · 113.7M unused this month
```

It's cached (recomputed at most every 10 minutes), so it's safe to render
constantly — a warm render is ~50ms. To remove it, restore
`settings.json.bak` or delete the `statusLine` key.

## How it measures stagnation (and why it's honest)

Everything is reported **per period** — this month, this week, and rolling
5-hour windows — and as **tokens used vs your plan's token allotment**, nothing
else.

For a period, **capacity = your plan's per-5h-window token budget × the number
of 5-hour windows the period spans** (your plan refreshes 24/7). What you didn't
use is what went stagnant.

Anthropic doesn't publish exact token ceilings, so the plan budgets are
*estimates*. Set yours precisely:

```bash
stagnant --plan max20            # pick your tier (pro | max5 | max20)
stagnant --weekly 30000000       # or set your real weekly output-token ceiling
```

## Roadmap

- [x] Claude Code (local transcript scan)
- [x] Live status-line widget (`stagnant install-statusline`)
- [ ] macOS menu-bar app
- [ ] Weekly "stagnation report" digest
- [ ] Calibration mode (learns your real ceiling by watching when you hit limits)
- [ ] Other subscriptions: Cursor, GitHub Copilot, ChatGPT/Codex, Gemini —
      same idea, one dashboard: *how much of everything you pay for is going stagnant.*

The thesis is bigger than Claude: **most software tells you how much you've
used. Almost nothing tells you how much you've left unused.** Stagnant Code is
that missing indicator — starting with Claude Code, expanding to every
subscription you're under-using.

## Architecture

```
src/
  index.js        CLI entry / arg parsing
  scan.js         stream-parse ~/.claude/projects/**/*.jsonl usage events
  windows.js      bucket into rolling 5h windows + weeks; derive your velocity
  stagnation.js   capacity − used = stagnant (idle-window + peak-relative)
  report.js       terminal render
  plans.js        optional, clearly-estimated plan ceilings
```

Zero dependencies. Runs on plain Node ≥ 18.
