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
indicator, weekly, and rolling 5-hour windows. Everything is in tokens.

```
  ▌ STAGNANT CODE  — how much of your plan you're leaving idle, in tokens

  THIS MONTH      ████████████████████░░  93% stagnant
                  used 14.2M · capacity 194.0M · idle windows 68/112

  THIS WEEK       ██████████████████░░░░  82% stagnant
                  used 3.4M · capacity 19.5M · idle windows 4/11

  THIS 5H WINDOW  ████████████████████░░  92% unused  (136K / 1.7M)

  BY MONTH        used      capacity   stagnant
  May 2026         5.8M     180.2M     97%
  Jun 2026        14.2M     194.0M     93%  ← now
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
▌ ███████░ 93/100 stagnant · 68 idle windows · 179.8M idle
```

It's cached (recomputed at most every 10 minutes), so it's safe to render
constantly — a warm render is ~50ms. To remove it, restore
`settings.json.bak` or delete the `statusLine` key.

## How it measures stagnation (and why it's honest)

Everything is reported **per period** — this month, this week, and rolling
5-hour windows — and **in tokens**, never fuzzy derived units.

Anthropic doesn't publish hard token limits, so we refuse to invent them.
Capacity for a period is computed from numbers we can *prove* from your data:

1. **Peak-relative capacity** — your single best 5-hour window proves what you
   and your plan are capable of together. A period's capacity is that proven
   peak × the number of 5-hour windows the period offered (your plan refreshes
   24/7). The shortfall against your own ceiling is what went stagnant — no
   vendor numbers, just you vs. your best self.

2. **Idle windows** — alongside the token figure, each period shows how many of
   its 5-hour refresh windows you never opened at all. Incontestable.

The optional `--plan` overlay compares the current month and week against rough
plan-ceiling *estimates*, always labelled as estimates and calibratable with
`--weekly`.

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
