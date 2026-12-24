# Multi-route pilot (2026-12-22)

Reproduce with `node experiments/multiroute-pilot.js`. Seeds 101–120, 20 trials per cell; balanced mission, max edge failure probability 0.35, no user closures. All algorithms start independently with the same initial battery and share the seeded disaster world. These are exploratory results, not a confirmatory test.

| Route | Wh | Fixed completed | Adaptive completed | Forecast completed |
|---|---:|---:|---:|---:|
| 0–95 | 24 | 0 | 0 | 0 |
| 0–95 | 32 | 12 | 12 | 10 |
| 0–95 | 40 | 14 | 14 | 14 |
| 12–83 | 24 | 3 | 5 | 7 |
| 12–83 | 32 | 14 | 14 | 14 |
| 12–83 | 40 | 15 | 15 | 14 |
| 24–71 | 24 | 5 | 6 | 8 |
| 24–71 | 32 | 14 | 13 | 14 |
| 24–71 | 40 | 15 | 15 | 14 |

## Audit
Forecast is a fixed-path scenario ranking heuristic, not a multistage policy. It evaluates only six closure scenarios and a limited set of RCSP candidate paths. It does not model future observations or energy uncertainty in its scenario ranking. It can reject a feasible route when no sampled candidate survives. FORECAST_NO_PATH is not proof of infeasibility. Its no-path category is not directly comparable to SAFE_ABORT without examining the reason. In this pilot, at 0–95, 32 Wh, it stranded once; at 24 Wh all 20 forecast trials reported no path. Hazard failure and energy outcomes must be reported separately.

The 20 seeds per cell are too few for strong conclusions; routes and budgets share seeds, so pooled trials are not independent. Do not tune on these seeds and then call them held-out validation. No physical validation or visual integration was performed. The existing partial-lookahead prototype is not integrated and is not a validated full-map policy.
