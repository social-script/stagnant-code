# Stagnant Code

**Every other tool shows what you spent. This shows what you wasted.**

You pay a flat monthly fee for Claude Code. That fee buys *capacity* — a budget
that refreshes every five hours, around the clock, whether you use it or not.
Most of the time, most of it evaporates unused. That unused capacity is your
**stagnant code**: the work your subscription was ready to do, and didn't.

Usage dashboards make you feel productive ("look how much you used!"). Stagnant
Code does the opposite — it shows you the gap between what you paid for and what
you actually pulled out of it.

```
  ▌ STAGNANT CODE  — the part of your plan that never shipped

  ███████████████████░░░░░░░░░  68% of your plan sat idle

  147 of 215 refresh windows went unopened. Your plan refilled every 5h,
  around the clock — you showed up for 68 of them.

  AT YOUR OWN PROVEN PEAK
  your best 5h window produced 1.7M tokens of work.
  if every refresh ran that hot, your plan had room for 372.1M.
  you produced 18.2M  ·  stagnant 353.9M

  ≈ 167 of your best coding days of capacity, left stagnant.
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
▌ █████░░░ 68/100 stagnant · 148 idle windows · ~168d wasted
```

It's cached (recomputed at most every 10 minutes), so it's safe to render
constantly — a warm render is ~50ms. To remove it, restore
`settings.json.bak` or delete the `statusLine` key.

## How it measures stagnation (and why it's honest)

Anthropic doesn't publish hard token limits, so we refuse to invent them. The
default report is built entirely from numbers we can *prove* from your own data:

1. **Idle refresh windows** — your plan resets every 5 hours, 24/7. We count how
   many of those windows since you started you never opened at all. This is the
   headline, and it's incontestable.

2. **Peak-relative capacity** — your single best 5-hour window proves what you
   and your plan are capable of together. If every refresh ran at *your own*
   proven peak, that's the capacity you were paying for. The shortfall against
   your own ceiling is what went stagnant. No vendor numbers — just you vs. your
   best self.

3. **Your velocity** — waste is translated into *your* units: "≈ N of your best
   coding days," using the median output of a day you actually worked.

The optional `--plan` overlay compares against rough plan-ceiling *estimates*,
always clearly labelled as estimates and calibratable with `--weekly`.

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
