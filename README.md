# ARRO
### Adaptive Resource Constrained Route Optimizer

ARRO is an experimental research project exploring route planning for autonomous ground robots operating with limited energy, uncertain terrain conditions and environmental hazards.

**Research question:** How should a ground robot select and adapt its route when the fastest, safest and most energy-efficient options may differ?

## Project objectives

ARRO investigates:

- Resource-constrained route planning under limited battery capacity.
- Energy-cost uncertainty across terrain conditions.
- Route selection under environmental and road-failure risks.
- Adaptive planning based on available resources.
- Future-aware mission-level decision-making under partial observability.

## Simulator

The repository includes a browser-based simulator in `ARRO-simulator.html`. Open it in a modern browser to explore the simulation.

The headless benchmark runs each strategy in an independently initialised episode using matched scenario seeds and common initial conditions. It captures each strategy’s first route, scores that route against the same seed’s ground-truth snapshot, and exports decision and traversal traces for all benchmark strategies. Route-quality results are displayed separately from whole-mission outcomes.

## Research status

ARRO is an ongoing experimental project. Its current environment is synthetic. Vehicle specifications, model parameters and hazard probabilities are illustrative assumptions unless explicitly measured and sourced.

The current route-planning work provides a foundation for further investigation. A proposed research direction is **adaptive mission-level decision-making**: reconsidering whether to continue, reroute, gather information, retreat or safely terminate a mission as conditions change.

A standalone mission-policy prototype now evaluates candidate actions from planner-belief forecast outcomes, enforces declared safety/resource constraints, handles task priorities and dependencies, and assesses whether information gathering improves the mission decision. It is experimental and is not yet connected to the live controller or headless benchmark.

## Repository structure

- `ARRO-simulator.html` — browser-based simulator and matched-seed benchmark with initial-route scoring and per-strategy traces.
- `experiments/route-evaluation.js` — common ground-truth snapshot route evaluator.
- `experiments/mission-policy.js` — standalone future-aware mission decision prototype.
- `experiments/*.test.js` — executable unit tests for route evaluation, mission decisions and the earlier lookahead prototype.
- `experiments/evaluation-and-mission-policy.md` — prototype scope, assumptions and test commands.
- `docs/research-overview.md` — research question, model and limitations.
- `docs/mission-planning-roadmap.md` — mission-planning architecture and integration gates.

## Limitations and research integrity

- No physical robot validation is currently claimed.
- Simulation parameters are not calibrated against a real vehicle.
- Synthetic hazard probabilities are not validated real-world failure frequencies.
- Independence assumptions may not represent real correlated environmental events.
- The current matched-seed world model is static in road condition. Stochastic energy and failure draws are keyed by scenario, directed edge and visit index, not absolute simulation time; this is not a time-varying hazard timeline.
- Initial route scoring is a frozen ground-truth snapshot, not a time-indexed replay. It does not prove end-to-end mission superiority.
- The full-information oracle and legacy non-battery-constrained references are not fair primary comparators; the fixed-weight versus adaptive-weight battery-RCSP pair is the primary controlled comparison.
- The mission-policy prototype consumes forecast outcomes supplied by a belief-based forecaster. The forecaster, candidate-action generator and execution adapter are not integrated.
- Experimental pilots and prototypes are exploratory, not confirmatory evidence.
- Simulation performance does not establish real-world reliability.

Please read the relevant experiment notes before interpreting any reported result. Preliminary findings should not be presented as established performance claims.

## Getting started

1. Clone or download this repository.
2. Open `ARRO-simulator.html` in a modern browser.
3. Explore the simulator and its route-planning experiments.
4. Read the research overview and experiment notes before drawing conclusions.

## Contributing

Technical criticism, reproducible bug reports, alternative methods and research suggestions are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Citation

If you use ARRO in research, see [CITATION.cff](CITATION.cff).

## Licence

ARRO is distributed under the MIT Licence. See [LICENSE](LICENSE).
