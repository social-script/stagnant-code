// Plan token allotments for Claude Code subscriptions.
//
// Stagnation is measured purely as tokens-used vs the tokens your plan makes
// available. Anthropic doesn't publish exact token ceilings, so these are
// configurable ESTIMATES expressed as an output-token budget per week (output
// tokens = the actual work the model produces for you). The per-window and
// per-month budgets derive from it. Calibrate to your real ceiling with
// `--weekly <tokens>` — every figure rescales accordingly.

export const WINDOWS_PER_WEEK = (7 * 24) / 5; // 33.6 rolling 5-hour windows

// Rough output-token ceilings per week. Output tokens are the expensive,
// scarce resource, so these are far smaller than total-token figures. Estimates
// only — calibrate with --weekly to your real limit.
export const PLANS = {
  pro: { id: "pro", label: "Pro ($20/mo)", weeklyOutputTokens: 3_000_000 },
  max5: { id: "max5", label: "Max 5x ($100/mo)", weeklyOutputTokens: 15_000_000 },
  max20: { id: "max20", label: "Max 20x ($200/mo)", weeklyOutputTokens: 30_000_000 },
};

export const DEFAULT_PLAN = "max20";

export function resolvePlan(opts = {}) {
  const base = PLANS[opts.plan] || PLANS[DEFAULT_PLAN];
  const plan = { ...base, estimated: true };
  if (opts.weekly) {
    plan.weeklyOutputTokens = opts.weekly;
    plan.estimated = false;
    plan.label = base.label + " (calibrated)";
  }
  plan.windowOutputTokens = plan.weeklyOutputTokens / WINDOWS_PER_WEEK;
  return plan;
}
