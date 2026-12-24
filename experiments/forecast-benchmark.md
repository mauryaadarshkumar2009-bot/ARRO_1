# Forecast benchmark integration
Date: 2026-12-22

The simulator's headless benchmark now includes experimental_forecast alongside the fixed and adaptive RCSP strategies. It uses the same scenario seeds, start, goal, battery and danger threshold, with each strategy maintaining its own state. The paired report compares forecast against fixed RCSP.

## Method
At each intersection, adjacent roads are observed by the existing headless loop. Six deterministic forecast graphs sample possible closures on unobserved roads using a nominal 0.14 × 0.35 closure probability. Forecast seeds are fixed and do not use the trial's hidden truth seed. RCSP generates candidate paths on the belief graph and each forecast graph. The planner ranks these candidates by the number of forecast graphs in which the entire path is open, then by conditional route cost. It executes the first edge and replans.

## Limitations
This is a restricted candidate-path approximation, not the full partial-observation planner in partial-lookahead.js. It does not model future observations explicitly, terrain damage, correlated energy uncertainty, or hazard failures in its forecast score. It is not an optimal policy or calibrated completion probability. Six scenarios are a small sample. A search limit is not proof of infeasibility. Forecast no-path and search-limit outcomes appear in the benchmark's Other category; inspect the trial CSV for exact statuses.

The live visual demonstration remains unchanged. No full-map benchmark results or superiority claims have been established in this integration step. Run the benchmark in the browser and export trial CSVs for paired analysis. Compare completion, safe abort, stranding, hazard failure and search-limit rates, not just time among completed missions.

## Checks
All three inline scripts passed JavaScript syntax compilation. An isolated test using the actual forecast function and RCSP solver on a four-node graph returned a feasible route at 5 Wh and no route at 0 Wh. This is not a full browser or statistical validation.
