'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'ARRO-simulator.html'), 'utf8');

assert.ok(html.includes('<script src="experiments/route-evaluation.js"></script>'));
assert.ok(html.includes('<script src="experiments/mission-policy.js"></script>'));

const marker = '<script>\n(() => {\n // =========================================================================\n // 1. COMPLEX CONTINUOUS TOPOGRAPHY: Z = f(X, Y)';
const start = html.indexOf(marker);
assert.notEqual(start, -1, 'main simulator script must be present after its modules');
const bodyStart = start + '<script>\n'.length;
const end = html.indexOf('</script>', bodyStart);
assert.notEqual(end, -1, 'main simulator script must close');
const mainScript = html.slice(bodyStart, end);
assert.doesNotThrow(() => new Function(mainScript), 'main browser simulator script must parse');

for (const token of [
  'initialAdjacentRoads',
  'SAME_INITIAL_ADJACENT_OBSERVATIONS',
  'FULL_TRUTH_ORACLE',
  'routeQualityRows.push',
  'decisionTraceRows.push',
  'traversalTraceRows.push',
  'renderRouteQualitySummary(routeQualityRows)',
  'arro-initial-route-quality.csv',
  'arro-headless-decision-traces.csv',
  'arro-headless-traversal-traces.csv',
  'initialRouteEvaluation'
]) {
  assert.ok(html.includes(token), 'simulator integration must contain: ' + token);
}

console.log('Simulator integration and main-script syntax tests passed');
