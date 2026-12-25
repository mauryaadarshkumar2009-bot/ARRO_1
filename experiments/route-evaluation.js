(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.ARROEvaluation = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function finiteNonNegative(value, label) {
    if (!Number.isFinite(value) || value < 0) {
      throw new TypeError(label + ' must be a finite non-negative number');
    }
    return value;
  }

  function edgeIdentifier(edge) {
    return edge && (edge.id != null ? String(edge.id) :
      edge.dirKey != null ? String(edge.dirKey) :
      edge.key != null ? String(edge.key) : null);
  }

  function evaluateRouteSnapshot(options) {
    const input = options || {};
    const route = input.route || [];
    const truthEdges = input.truthEdges || [];
    const origin = input.origin;
    const destination = input.destination;
    const initialBatteryWh = finiteNonNegative(input.initialBatteryWh, 'initialBatteryWh');
    const reserveWh = finiteNonNegative(input.reserveWh == null ? 0 : input.reserveWh, 'reserveWh');
    const maxCumulativeRisk = input.maxCumulativeRisk == null
      ? Infinity : finiteNonNegative(input.maxCumulativeRisk, 'maxCumulativeRisk');
    const maxEdgeFailureProbability = input.maxEdgeFailureProbability == null
      ? 1 : input.maxEdgeFailureProbability;
    if (!(maxEdgeFailureProbability >= 0 && maxEdgeFailureProbability <= 1)) {
      throw new RangeError('maxEdgeFailureProbability must be between 0 and 1');
    }
    if (!Array.isArray(route) || !Array.isArray(truthEdges)) {
      throw new TypeError('route and truthEdges must be arrays');
    }

    const byId = new Map();
    for (const edge of truthEdges) {
      const id = edgeIdentifier(edge);
      if (id == null) throw new TypeError('Every truth edge needs id, dirKey or key');
      if (byId.has(id)) throw new Error('Duplicate truth edge identifier: ' + id);
      byId.set(id, edge);
    }

    const forbiddenRegions = new Set((input.forbiddenRegions || []).map(String));
    const violations = [];
    const segments = [];
    let currentNode = origin;
    let distanceM = 0;
    let timeSec = 0;
    let energyWh = 0;
    let cumulativeRisk = 0;
    let maxObservedFailureProbability = 0;

    for (let index = 0; index < route.length; index++) {
      const item = route[index];
      const id = typeof item === 'string' ? item : edgeIdentifier(item);
      if (id == null) {
        violations.push({ code: 'INVALID_ROUTE_EDGE', index: index, detail: 'Route edge has no stable identifier' });
        continue;
      }
      const edge = byId.get(id);
      if (!edge) {
        violations.push({ code: 'MISSING_EDGE', edgeId: id, index: index });
        continue;
      }
      if (edge.from !== currentNode) {
        violations.push({
          code: 'DISCONNECTED_PATH',
          edgeId: id,
          expectedFrom: currentNode,
          actualFrom: edge.from,
          index: index
        });
      }
      currentNode = edge.to;

      const edgeDistance = finiteNonNegative(edge.distanceM, 'edge.distanceM');
      const edgeTime = finiteNonNegative(edge.timeSec, 'edge.timeSec');
      const edgeEnergy = finiteNonNegative(edge.energyWh, 'edge.energyWh');
      const pFail = edge.pFail == null ? 0 : edge.pFail;
      if (!(Number.isFinite(pFail) && pFail >= 0 && pFail <= 1)) {
        throw new RangeError('edge.pFail must be between 0 and 1');
      }
      const edgeRisk = edge.risk == null
        ? (pFail === 1 ? Infinity : -Math.log1p(-pFail))
        : finiteNonNegative(edge.risk, 'edge.risk');

      distanceM += edgeDistance;
      timeSec += edgeTime;
      energyWh += edgeEnergy;
      cumulativeRisk += edgeRisk;
      maxObservedFailureProbability = Math.max(maxObservedFailureProbability, pFail);

      if (edge.closed) {
        violations.push({ code: 'CLOSED_EDGE', edgeId: id, index: index });
      }
      if (pFail > maxEdgeFailureProbability) {
        violations.push({
          code: 'EDGE_FAILURE_LIMIT',
          edgeId: id,
          probability: pFail,
          limit: maxEdgeFailureProbability,
          index: index
        });
      }

      const regions = (edge.regionIds || (edge.regionId == null ? [] : [edge.regionId])).map(String);
      for (const regionId of regions) {
        if (forbiddenRegions.has(regionId)) {
          violations.push({ code: 'FORBIDDEN_REGION', edgeId: id, regionId: regionId, index: index });
        }
      }

      segments.push({
        index: index,
        edgeId: id,
        from: edge.from,
        to: edge.to,
        distanceM: edgeDistance,
        timeSec: edgeTime,
        energyWh: edgeEnergy,
        risk: edgeRisk,
        failureProbability: pFail,
        closed: Boolean(edge.closed),
        regionIds: regions
      });
    }

    const arrived = currentNode === destination;
    if (!arrived) {
      violations.push({
        code: 'WRONG_DESTINATION',
        expectedDestination: destination,
        actualNode: currentNode
      });
    }

    const remainingBatteryWh = initialBatteryWh - energyWh;
    if (remainingBatteryWh < reserveWh - 1e-9) {
      violations.push({
        code: 'BATTERY_RESERVE_BREACH',
        remainingBatteryWh: remainingBatteryWh,
        reserveWh: reserveWh
      });
    }
    if (cumulativeRisk > maxCumulativeRisk + 1e-12) {
      violations.push({
        code: 'CUMULATIVE_RISK_LIMIT',
        cumulativeRisk: cumulativeRisk,
        limit: maxCumulativeRisk
      });
    }

    const signature = segments.map(function (segment) { return segment.edgeId; }).join('|');
    const metrics = {
      distanceM: distanceM,
      timeSec: timeSec,
      energyWh: energyWh,
      remainingBatteryWh: remainingBatteryWh,
      cumulativeRisk: cumulativeRisk,
      survivalProbability: Number.isFinite(cumulativeRisk) ? Math.exp(-cumulativeRisk) : 0,
      maximumEdgeFailureProbability: maxObservedFailureProbability,
      edgeCount: segments.length
    };

    const estimate = input.plannerEstimate || null;
    const predictionError = estimate ? {
      energyWh: Number.isFinite(estimate.energyWh) ? metrics.energyWh - estimate.energyWh : null,
      timeSec: Number.isFinite(estimate.timeSec) ? metrics.timeSec - estimate.timeSec : null,
      distanceM: Number.isFinite(estimate.distanceM) ? metrics.distanceM - estimate.distanceM : null
    } : null;

    return {
      mode: 'frozen_snapshot',
      origin: origin,
      destination: destination,
      finalNode: currentNode,
      arrived: arrived,
      feasible: arrived && violations.length === 0,
      violations: violations,
      routeSignature: signature,
      route: segments.map(function (segment) { return segment.edgeId; }),
      segments: segments,
      metrics: metrics,
      plannerEstimate: estimate,
      predictionError: predictionError
    };
  }

  return {
    evaluateRouteSnapshot: evaluateRouteSnapshot
  };
});
