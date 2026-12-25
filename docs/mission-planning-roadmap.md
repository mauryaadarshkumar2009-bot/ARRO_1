# Mission-aware planning research roadmap

Status: research design plus a standalone tested policy prototype; not integrated into the live mission controller or validated.

## Question
Can a future-aware policy improve mission completion under partial observability and limited battery, while respecting the same safety constraints as baseline planners?

## Proposed design
- Define success as reaching the goal with required reserve and without violating hard safety limits.
- Model future energy, hazards and observations; distinguish hard limits from preferences.
- Evaluate candidate actions using a finite lookahead or rollout; replan after observations.
- Consider continue, reroute, gather information when physically possible, retreat and safe abort. Define the costs and feasibility of each action explicitly.
- Estimate completion probability and retain fallback options. Do not claim that a forecast guarantees success.

## Evaluation
Compare against a battery-constrained fixed-weight planner and a myopic mission-aware planner, using the same exogenous scenario and independent robot state. Include an oracle only as a full-information reference, not as a fair baseline. Hold out seeds and scenarios from tuning. Report completion, safety violations, aborts, energy, time and uncertainty intervals; examine cases where lookahead fails. Log decisions and assumptions.

The headless benchmark now records every strategy's initial route and scores it against the same seed's ground-truth static map. It exports per-policy decision and traversal traces. Every non-oracle strategy receives the same initial adjacent-road observations; the oracle is explicitly labelled as full-information. Route-score results are separate from whole-mission results.

The standalone `experiments/mission-policy.js` prototype implements the action-evaluation core: continue, gather information, reroute, safe wait, retreat, request assistance and abort. It requires a mission specification, task priorities/dependencies, explicit safety/resource constraints and matched forecast outcomes labelled as planner belief. It returns a decision log with rejected actions and reasons. It is not yet a forecaster, complete POMDP solver or live controller.

## Open questions
- Does lookahead improve completion beyond a well-designed constrained planner?
- How should the horizon and uncertainty model be calibrated?
- When is information gathering worth its cost?
- Are the existing synthetic terrain and energy assumptions realistic?

## Current limitations
The simulator is synthetic. The environment's road-condition truth is sampled once per episode, while hazard and energy draws are keyed by scenario, directed edge and visit count; they are not keyed by absolute simulation time. Time-varying hazards therefore remain a separate model extension. The initial-route scorecard uses one frozen truth snapshot, not dynamic replay.

The route evaluator and headless trace exports are integrated in the browser benchmark, but this branch still requires a browser smoke test and matched-seed rerun before the changed benchmark is accepted. The mission-policy prototype is unit-tested but not wired to the live controller or benchmark. Existing and new experiments remain exploratory until the frozen model, code conformance and statistical plan pass validation. No physical validation is claimed.
