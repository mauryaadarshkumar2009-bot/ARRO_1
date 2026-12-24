# Full-map pilot, 2026-12-22

Reproduce: `node experiments/full-map-pilot.js`. Extracted actual simulator graph and headless solver; executed seeds 1–100 with start 0, target 95, balanced mission, 32 Wh, maximum edge failure probability 0.35, no user closures. Each strategy has its own position and battery. This is a pilot, not physical validation.

| Strategy | Completed | Safe abort | Hazard fail | Stranded | Forecast no path |
|---|---:|---:|---:|---:|---:|
| Fixed battery RCSP | 54 | 36 | 9 | 1 | 0 |
| Adaptive battery RCSP | 60 | 29 | 10 | 1 | 0 |
| Experimental forecast | 56 | 0 | 19 | 0 | 25 |

Paired forecast vs fixed: both complete 42, forecast only 14, fixed only 12, neither 32. Difference +2 percentage points; approximate paired standard error 5.1 percentage points. This is not evidence of a reliable improvement. Forecast no-path is not equivalent to physical infeasibility or necessarily a safe abort. Forecast uses six synthetic closure scenarios, not full future observation planning. Hazard outcomes are stochastic and routes differ. No superiority claim is justified. No full browser/UI test was performed.

Next: preregister multiple start/goal pairs, battery budgets and seeds; compare paired outcomes, report uncertainty and all failure categories. Audit the forecast no-path handling and candidate coverage before expanding the experiment. Do not tune on the evaluation seeds.
