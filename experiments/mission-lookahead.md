# Experimental mission lookahead

`experiments/mission-lookahead.js` is a standalone, two-stage prototype, not the live ARRO controller.

## Decision rule
Given a current node, battery, candidate first edges and a probability-weighted forecast ensemble, evaluate each first edge against the cheapest feasible continuation in each forecast. Rank by forecast completion probability, then by cost conditional on completion. A zero-probability completion returns NO_FORECAST_COMPLETION rather than claiming physical infeasibility.

## Assumptions and limits
- Forecasts must be constructed from information available at decision time. Never pass the simulator's hidden truth graph.
- The first edge's energy is assumed known; the entire scenario is assumed revealed after that edge. This is optimistic and may overestimate completion probability.
- No stochastic hazard failures, return-to-base, correlation estimation, online belief updates or physical validation are included.
- Continuation enumerates simple paths, so it is intended only for small graphs. Costs and energies must be nonnegative. No search cap is implemented.
- A forecast probability is not an empirical success rate or a safety guarantee.
- Existing simulator results do not include this prototype.

## Next integration gates
1. Define a causal observation model and forecast ensemble using only observed information.
2. Replace full revelation with observation-consistent recourse and bounded search.
3. Model correlated energy shocks and test calibration on held-out seeds.
4. Compare with battery-constrained fixed-weight and adaptive baselines using identical starts, information, safety rules and paired scenarios.
5. Report completion, stranding, safe abort, hazard failure, search limit and runtime separately. Pre-register parameters before evaluation.
6. Integrate into the live interface only after numerical and browser tests.
