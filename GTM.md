# Stagnant Code — Go-To-Market Playbook

The product is free and one command. GTM is therefore about **distribution + a
viral number**, not sales. Everything below is built; this is the launch order.

## Positioning (the one line)

> **Every tool shows what you used. Stagnant Code shows what you wasted.**

Emotional hook: **loss aversion.** "You're throwing away 68% of what you pay
for" beats any feature list. The Stagnation Score is the shareable artifact.

Target user: Claude Code Pro/Max subscribers — devs who feel vaguely guilty
their $100–200/mo plan sits idle. They already follow AI-dev accounts and lurk
r/ClaudeAI. Highly reachable, highly online.

## Launch status (live)

- ✅ **GitHub:** https://github.com/social-script/stagnant-code (public)
- ✅ **Landing page:** https://web-seven-bay-40.vercel.app (Vercel prod)
- ✅ **Status-line widget** + **macOS menu-bar app** built and working
- ⬜ **npm publish** — needs `npm login` (see step 0.1)
- ⬜ **Formspree id** in `web/index.html`, then redeploy
- ⬜ Point a real domain at the Vercel deployment

## 0. Ship it (one-time, ~30 min)

1. **Publish to npm** so `npx stagnant-code` works for everyone:
   ```bash
   cd stagnant-code
   npm login
   npm publish --access public
   npx stagnant-code        # verify from a clean shell
   ```
2. **Push to GitHub** (`socialscript/stagnant-code`) — update the repo URLs in
   package.json if the org name differs. A public repo is social proof + the
   "Star" is a soft conversion.
3. **Deploy the landing page** (`web/index.html`, zero build):
   ```bash
   npx vercel deploy web --prod      # or: drag web/ into Netlify, or CF Pages
   ```
   Point a domain at it — `stagnantcode.dev` or a Social Script subdomain.
4. **Wire the waitlist**: create a free Formspree form, replace `REPLACE_ME` in
   `web/index.html` with the form id. (Captures the email for the menu-bar app +
   future integrations — that's the actual product funnel.)

## 1. Launch channels (in order of fit)

| Channel | Angle | Asset |
|---|---|---|
| **r/ClaudeAI, r/ClaudeCode** | "I built a tool that shows how much of your Claude plan you're wasting. Mine was 68%." | screenshot of `--share` card |
| **X / Twitter** | Post your own score card. Tag it `#ClaudeCode`. Ask people to reply theirs. | `--share` card image |
| **Hacker News (Show HN)** | "Show HN: Stagnant Code – the unused half of your Claude Code subscription" | landing page + repo |
| **Product Hunt** | Launch once the menu-bar widget exists (needs a visual). | demo gif |
| **Dev newsletters / AI-tool roundups** | TLDR, Ben's Bites — they cover novel CC tooling. | one-paragraph pitch below |

The mechanic that compounds: **the score is competitive.** Every person who runs
`--share` and posts their number is an ad that also dares their followers to
check theirs. Lean into "what's your Stagnation Score?" as the campaign.

## 2. Ready-to-use copy

**Reddit / forum post:**
> Every usage tracker shows what you've spent on Claude Code. I wanted the
> opposite — how much of the plan I pay for I'm *not* using. So I built Stagnant
> Code. It reads your local transcripts and tells you how many of your 5-hour
> refresh windows you never opened. Mine: 68% idle. Try yours (nothing leaves
> your machine): `npx stagnant-code`

**Show HN one-liner:**
> Show HN: Stagnant Code — see the unused half of your Claude Code subscription

**Newsletter pitch (1 para):**
> Stagnant Code is a one-command CLI (`npx stagnant-code`) that flips usage
> tracking on its head: instead of what you spent, it shows what you wasted —
> the idle refresh windows of your flat-rate Claude Code plan, scored 0–100.
> Runs fully local. Built to expand to Cursor, Copilot and ChatGPT next.

## 3. Where the money is (later)

The CLI is the free top-of-funnel. Monetizable layers:
- **Menu-bar / status-line widget** — always-on Stagnation Score. Cheap paid app.
- **Team dashboard** — managers see aggregate plan utilization across seats.
  This is the real B2B wedge: "you're paying for 12 Max seats at 40% utilization."
- **Multi-subscription dashboard** — Cursor + Copilot + ChatGPT + Gemini waste in
  one view. Subscription.

Free CLI → waitlist email → widget → team dashboard is the funnel. Capture the
email now (step 0.4) even though only the CLI exists.

## 4. Honesty guardrail (don't break this)

The credibility of the whole product is that the numbers are provable from the
user's own data. Never ship a headline metric that depends on a fabricated
Anthropic limit. The idle-window and peak-relative metrics are safe; the
`--plan` overlay must always stay labelled "estimate."
