# ARRO evaluation and mission-decision prototypes

This document describes the route evaluator now used by the headless benchmark and the standalone mission-policy prototype. The route scorer is integrated for initial-route snapshot evaluation; the mission policy remains an isolated decision-evaluation module and is not yet integrated into the live controller.

## 1. Route evaluator

- \`route-evaluation.js\` scores a saved path against a supplied ground-truth edge set.
- It checks route continuity, destination arrival, closed edges, per-edge failure limits, battery reserve, cumulative risk and forbidden regions.
- It reports the same physical metrics and violations for every route. Optional planner estimates are retained separately so prediction error can be measured without letting a planner score itself.
- The headless benchmark calls it on every strategy's first planned route using that scenario's same ground-truth road snapshot.
- The browser benchmark displays a strategy-level route scorecard and exports `arro-initial-route-quality.csv`, `arro-headless-decision-traces.csv` and `arro-headless-traversal-traces.csv`.
- Its current mode is a frozen snapshot. It does not simulate time-varying hazards.

Run:

\`\`\`sh
node experiments/route-evaluation.test.js
\`\`\`

## 2. Mission decision policy prototype

- \`mission-policy.js\` is a pure decision-evaluation module based on the proposed future-aware mission architecture.
- A mission explicitly declares its goal, task priorities, required tasks, resource reserve, cumulative risk budget, deadline, minimum safe-terminal probability and (when sensing is considered) an information-gathering budget.
- The planner supplies forecast scenarios derived from its belief state. The module rejects forecasts not labelled \`planner_belief\`; evaluator-only ground truth must not be passed to it.
- Candidate actions include continue, gather information, reroute, wait, retreat, request assistance and abort.
- Each action is evaluated across the same matched scenario IDs and probabilities.
- Hard constraint failures reject an action; they are not offset by shorter time or lower energy.
- Admissible actions are ranked lexicographically: mission completion probability, declared task-priority score, safe-terminal probability, ending battery, time and energy.
- Information gathering is only considered worthwhile when it has positive expected entropy reduction, stays within the mission-declared information budget, and improves the same lexicographic mission/resource ordering over the best admissible non-information action. Each forecast must report sensing energy/time separately from downstream mission energy/time.
- Battery accounting is checked: ending battery must equal current battery minus forecast energy use. Optional task dependencies are validated and enforced when scoring completed tasks.
- Hard safety violations, forbidden-region entry, reserve breaches, cumulative-risk-limit breaches, deadlines and task-dependency violations reject a candidate; they cannot be compensated by shorter time or lower energy.
- Every selection returns a structured decision log including rejected actions and reasons.

This is a forecast-outcome evaluator, not a trained predictor, a complete POMDP solver or a live robot controller. It depends on calibrated forecasts and correctly supplied candidate-action outcomes. It deliberately does not invent weights when mission priorities are missing.

Run:

\`\`\`sh
node experiments/mission-policy.test.js
\`\`\`

## Integration boundary

The route evaluator is connected to the headless benchmark. A browser smoke test and new matched-seed rerun are still required before treating its outputs as validated.

The mission-policy prototype still needs adapters that construct calibrated belief-based forecast scenarios, enumerate feasible candidate actions and translate the selected action into execution. Its current implementation is an isolated decision core. It does not implement a forecast model, mission interpreter UI or live controller integration.
