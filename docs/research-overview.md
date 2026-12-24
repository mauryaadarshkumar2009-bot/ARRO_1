# ARRO research overview

## Research question

How can a ground robot select routes under limited battery capacity, uncertain terrain energy costs and road-failure risk?

## Model

The simulator represents roads as directed graph edges with time, energy, estimated failure probability and uncertainty. Terrain elevation is represented by a continuous function Z=f(x,y). The planner uses a resource-constrained shortest-path formulation with a battery budget and a maximum acceptable per-edge failure probability.

The objective combines normalized time, energy, log-survival risk and energy variance. Adaptive weights respond to battery slack. Under independent edge failures, path survival is the product of edge survival probabilities; negative log survival is additive.

## Evaluation

The simulator includes a matched fixed-weight battery-constrained baseline, adaptive RCSP, other route strategies, Monte Carlo benchmarking, paired comparisons, calibration, sensitivity sweeps, correlated-noise stress tests, adaptation ablation and map/scaling tests. It also offers an exhaustive small-subgraph solver check.

## Limitations

This is a synthetic simulation. The 42 kg vehicle, 32 Wh battery and other parameters are assumed, not measured hardware specifications. Failure probabilities are scenario inputs, not validated frequencies. Independence assumptions may not hold. Physical calibration and independent solver validation are needed before making real-world performance claims. No benchmark results are asserted here without exported data.

## Source

ARRO_c2-v14-parallel-race-fixed.html, internally labelled ARRO v17 Phase 1M.1 (v13 Parallel Race).
