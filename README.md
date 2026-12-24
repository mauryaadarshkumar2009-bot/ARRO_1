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

The simulator includes terrain visualisation, route comparisons, battery and energy modelling, hazard and uncertainty modelling, mission simulation and data-export functionality.

## Research status

ARRO is an ongoing experimental project. Its current environment is synthetic. Vehicle specifications, model parameters and hazard probabilities are illustrative assumptions unless explicitly measured and sourced.

The current route-planning work provides a foundation for further investigation. A proposed research direction is **adaptive mission-level decision-making**: reconsidering whether to continue, reroute, gather information, retreat or safely terminate a mission as conditions change.

This decision-making layer is a proposed research direction. It should not be interpreted as a completed, integrated or validated capability.

## Repository structure

- `ARRO-simulator.html` — browser-based simulator.
- `docs/research-overview.md` — research question, model and limitations.
- `docs/mission-planning-roadmap.md` — proposed mission-planning direction.
- `experiments/` — experimental prototypes, tests and preliminary reports.

## Limitations and research integrity

- No physical robot validation is currently claimed.
- Simulation parameters are not calibrated against a real vehicle.
- Synthetic hazard probabilities are not validated real-world failure frequencies.
- Independence assumptions may not represent real correlated environmental events.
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
