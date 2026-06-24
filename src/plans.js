// Plan capacity presets for Claude Code subscriptions.
//
// IMPORTANT: Anthropic does not publish hard token numbers for plan limits —
// they're described in fuzzy "messages / usage" terms and shift over time.
// These are *configurable estimates* expressed as an output-token budget per
// rolling 5-hour window and per week. Output tokens are the scarce resource:
// they're the actual code/work the model produces for you. Calibrate with
// `--weekly <tokens>` or a ~/.stagnant.json config if you know your real ceiling.
//
// The stagnation math (capacity − used) is robust regardless of the exact
// number — change the budget and every figure rescales honestly.

export const PLANS = {
  pro: {
    id: "pro",
    label: "Pro ($20/mo)",
    // ~45 Claude Code prompts / 5h is the common community estimate for Pro.
    windowOutputTokens: 1_000_000,
    weeklyOutputTokens: 12_000_000,
  },
  max5: {
    id: "max5",
    label: "Max 5x ($100/mo)",
    windowOutputTokens: 5_000_000,
    weeklyOutputTokens: 60_000_000,
  },
  max20: {
    id: "max20",
    label: "Max 20x ($200/mo)",
    windowOutputTokens: 20_000_000,
    weeklyOutputTokens: 240_000_000,
  },
};

export const DEFAULT_PLAN = "max20";

export function resolvePlan(opts = {}) {
  const base = PLANS[opts.plan] || PLANS[DEFAULT_PLAN];
  const plan = { ...base, estimated: true };
  // The estimated-ceiling comparison only shows when the user opts in.
  plan.overlay = Boolean(opts.plan || opts.weekly);
  if (opts.weekly) {
    plan.weeklyOutputTokens = opts.weekly;
    plan.windowOutputTokens = Math.round(opts.weekly / 7 / (24 / 5)); // weekly -> per 5h window
    plan.estimated = false;
    plan.label = base.label + " (calibrated)";
  }
  return plan;
}
