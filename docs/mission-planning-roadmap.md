# Mission-aware planning research roadmap

Status: proposed research, not implemented or validated.

## Question
Can a future-aware policy improve mission completion under partial observability and limited battery, while respecting the same safety constraints as baseline planners?

## Proposed design
- Define success as reaching the goal with required reserve and without violating hard safety limits.
- Model future energy, hazards and observations; distinguish hard limits from preferences.
- Evaluate candidate actions using a finite lookahead or rollout; replan after observations.
- Consider continue, reroute, gather information when physically possible, retreat and safe abort. Define the costs and feasibility of each action explicitly.
- Estimate completion probability and retain fallback options. Do not claim that a forecast guarantees success.

## Evaluation
Compare against a battery-constrained fixed-weight planner and a myopic mission-aware planner, using the same exogenous scenario and independent robot state. Include an oracle only as an upper-bound reference. Hold out seeds and scenarios from tuning. Report completion, safety violations, aborts, energy, time and uncertainty intervals; examine cases where lookahead fails. Log decisions and assumptions.

## Open questions
- Does lookahead improve completion beyond a well-designed constrained planner?
- How should the horizon and uncertainty model be calibrated?
- When is information gathering worth its cost?
- Are the existing synthetic terrain and energy assumptions realistic?

## Current limitations
The simulator is synthetic. Prior development runs are not confirmatory evidence. Independent route state, reproducibility and browser behaviour require verification before claiming results. No physical validation is claimed.
