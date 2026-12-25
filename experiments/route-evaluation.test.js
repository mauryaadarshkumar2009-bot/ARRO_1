'use strict';
const assert = require('node:assert/strict');
const { evaluateRouteSnapshot } = require('./route-evaluation.js');

const edges = [
  { dirKey: 'S-A', from: 'S', to: 'A', distanceM: 100, timeSec: 10, energyWh: 2, pFail: 0.01, risk: 0.01005 },
  { dirKey: 'A-G', from: 'A', to: 'G', distanceM: 120, timeSec: 15, energyWh: 3, pFail: 0.02, risk: 0.02020 },
  { dirKey: 'S-B', from: 'S', to: 'B', distanceM: 150, timeSec: 12, energyWh: 2.5, pFail: 0.005, risk: 0.00501 },
  { dirKey: 'B-G', from: 'B', to: 'G', distanceM: 150, timeSec: 14, energyWh: 2.5, pFail: 0.005, risk: 0.00501 },
  { dirKey: 'S-X', from: 'S', to: 'X', distanceM: 50, timeSec: 5, energyWh: 1, pFail: 0.001, risk: 0.001, regionId: 'restricted' }
];

const short = evaluateRouteSnapshot({
  route: ['S-A', 'A-G'], truthEdges: edges, origin: 'S', destination: 'G',
  initialBatteryWh: 10, reserveWh: 2, maxCumulativeRisk: 0.1, maxEdgeFailureProbability: 0.05,
  plannerEstimate: { energyWh: 4.8, timeSec: 25, distanceM: 220 }
});
const safe = evaluateRouteSnapshot({
  route: ['S-B', 'B-G'], truthEdges: edges, origin: 'S', destination: 'G',
  initialBatteryWh: 10, reserveWh: 2, maxCumulativeRisk: 0.1, maxEdgeFailureProbability: 0.05
});
assert.equal(short.feasible, true);
assert.equal(safe.feasible, true);
assert.equal(short.metrics.distanceM, 220);
assert.equal(short.metrics.energyWh, 5);
assert.equal(safe.metrics.energyWh, 5);
assert.ok(safe.metrics.cumulativeRisk < short.metrics.cumulativeRisk);
assert.ok(Math.abs(short.predictionError.energyWh - 0.2) < 1e-9);

const closed = evaluateRouteSnapshot({
  route: ['S-A', 'A-G'], truthEdges: edges.map(e => e.dirKey === 'A-G' ? Object.assign({}, e, { closed: true }) : e),
  origin: 'S', destination: 'G', initialBatteryWh: 10
});
assert.equal(closed.feasible, false);
assert.ok(closed.violations.some(v => v.code === 'CLOSED_EDGE'));

const reserveBreach = evaluateRouteSnapshot({
  route: ['S-A', 'A-G'], truthEdges: edges, origin: 'S', destination: 'G',
  initialBatteryWh: 6, reserveWh: 2
});
assert.ok(reserveBreach.violations.some(v => v.code === 'BATTERY_RESERVE_BREACH'));

const forbidden = evaluateRouteSnapshot({
  route: ['S-X'], truthEdges: edges, origin: 'S', destination: 'X',
  initialBatteryWh: 5, forbiddenRegions: ['restricted']
});
assert.ok(forbidden.violations.some(v => v.code === 'FORBIDDEN_REGION'));

const disconnected = evaluateRouteSnapshot({
  route: ['A-G'], truthEdges: edges, origin: 'S', destination: 'G', initialBatteryWh: 10
});
assert.ok(disconnected.violations.some(v => v.code === 'DISCONNECTED_PATH'));

console.log('Route evaluation tests passed');
