'use strict';
const assert = require('node:assert/strict');
const { evaluateDecision } = require('./mission-policy.js');

const mission = {
  id: 'rescue-demo',
  goalNode: 'G',
  tasks: [
    { id: 'rescue', priority: 5, required: true },
    { id: 'sample', priority: 1, required: false, dependencies: ['rescue'] }
  ],
  constraints: {
    reserveWh: 2,
    maxCumulativeRisk: 0.2,
    deadlineSec: 100,
    minSafeTerminalProbability: 0.9,
    informationBudget: { maxEnergyWh: 2, maxTimeSec: 5 }
  }
};

function outcome(overrides) {
  return Object.assign({
    terminalNode: 'G',
    completedTaskIds: ['rescue'],
    terminalSafe: true,
    endingBatteryWh: 6,
    energyUsedWh: 4,
    timeUsedSec: 40,
    cumulativeRisk: 0.05,
    safetyViolations: [],
    enteredForbiddenRegion: false
  }, overrides || {});
}
function action(id, type, a, b) {
  return {
    id: id,
    type: type,
    outcomes: [
      { scenarioId: 's1', probability: 0.5, outcome: a },
      { scenarioId: 's2', probability: 0.5, outcome: b }
    ]
  };
}

const result = evaluateDecision({
  mission: mission,
  state: { currentNode: 'S', batteryWh: 10, elapsedTimeSec: 0 },
  forecasts: { source: 'planner_belief' },
  actions: [
    action('continue', 'continue',
      outcome({ completedTaskIds: ['rescue'] }),
      outcome({ terminalNode: 'SAFE_ZONE', completedTaskIds: [], timeUsedSec: 50 })),
    action('sense-then-route', 'gather_information',
      outcome({ endingBatteryWh: 4.2, energyUsedWh: 5.8, timeUsedSec: 43, entropyBeforeBits: 2, entropyAfterBits: 1, informationEnergyCostWh: 0.5, informationTimeCostSec: 3 }),
      outcome({ endingBatteryWh: 4.2, energyUsedWh: 5.8, timeUsedSec: 43, entropyBeforeBits: 2, entropyAfterBits: 1, informationEnergyCostWh: 0.5, informationTimeCostSec: 3 })),
    action('unsafe-shortcut', 'continue',
      outcome({}),
      outcome({ safetyViolations: ['risk-limit-breached'] }))
  ]
});

assert.equal(result.selectedAction.id, 'sense-then-route');
assert.equal(result.selectedAction.valueOfInformation.worthwhile, true);
assert.equal(result.selectedAction.completionProbability, 1);
assert.ok(result.evaluatedActions.find(a => a.id === 'unsafe-shortcut').admissible === false);
assert.ok(result.evaluatedActions.find(a => a.id === 'unsafe-shortcut').rejectionReasons.length > 0);

assert.throws(() => evaluateDecision({
  mission: mission,
  state: { batteryWh: 10, elapsedTimeSec: 0 },
  forecasts: { source: 'ground_truth' },
  actions: [action('x', 'continue', outcome(), outcome())]
}), /planner_belief/);

assert.throws(() => evaluateDecision({
  mission: mission,
  state: { batteryWh: 10, elapsedTimeSec: 0 },
  forecasts: { source: 'planner_belief' },
  actions: [
    action('a', 'continue', outcome(), outcome()),
    { id: 'b', type: 'reroute', outcomes: [{ scenarioId: 'other', probability: 1, outcome: outcome() }] }
  ]
}), /same matched scenario set/);

const noInfo = evaluateDecision({
  mission: mission,
  state: { batteryWh: 10, elapsedTimeSec: 0 },
  forecasts: { source: 'planner_belief' },
  actions: [
    action('continue', 'continue', outcome(), outcome()),
    action('sense', 'gather_information',
      outcome({ entropyBeforeBits: 1, entropyAfterBits: 1, informationEnergyCostWh: 0.5, informationTimeCostSec: 2 }),
      outcome({ entropyBeforeBits: 1, entropyAfterBits: 1, informationEnergyCostWh: 0.5, informationTimeCostSec: 2 }))
  ]
});
assert.equal(noInfo.selectedAction.id, 'continue');
assert.equal(noInfo.evaluatedActions.find(a => a.id === 'sense').admissible, false);

console.log('Mission policy tests passed');
