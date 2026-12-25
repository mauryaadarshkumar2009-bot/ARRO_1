(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.ARROMissionPolicy = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const ACTION_TYPES = new Set([
    'continue', 'gather_information', 'reroute', 'wait',
    'retreat', 'request_assistance', 'abort'
  ]);

  function requireFinite(value, label, minimum) {
    if (!Number.isFinite(value) || value < minimum) {
      throw new TypeError(label + ' must be a finite number greater than or equal to ' + minimum);
    }
    return value;
  }

  function validateMission(mission) {
    if (!mission || !mission.id || mission.goalNode == null) {
      throw new TypeError('mission.id and mission.goalNode are required');
    }
    if (!Array.isArray(mission.tasks)) throw new TypeError('mission.tasks must be an array');
    const ids = new Set();
    let totalPriority = 0;
    for (const task of mission.tasks) {
      if (!task || task.id == null || ids.has(String(task.id))) {
        throw new TypeError('Mission tasks need unique IDs');
      }
      if (typeof task.required !== 'boolean') {
        throw new TypeError('Each task must explicitly declare required: true or false');
      }
      requireFinite(task.priority, 'task.priority', 0.000001);
      ids.add(String(task.id));
      totalPriority += task.priority;
    }
    if (totalPriority <= 0) throw new TypeError('At least one task with positive priority is required');

    const taskById = new Map(mission.tasks.map(task => [String(task.id), task]));
    for (const task of mission.tasks) {
      const dependencies = task.dependencies == null ? [] : task.dependencies;
      if (!Array.isArray(dependencies)) throw new TypeError('task.dependencies must be an array');
      for (const dependency of dependencies) {
        const dependencyId = String(dependency);
        if (!ids.has(dependencyId) || dependencyId === String(task.id)) {
          throw new TypeError('Task dependency must reference a different existing task: ' + dependencyId);
        }
      }
    }
    const visiting = new Set(), visited = new Set();
    function visitTask(id) {
      if (visiting.has(id)) throw new TypeError('Mission task dependencies contain a cycle');
      if (visited.has(id)) return;
      visiting.add(id);
      const task = taskById.get(id);
      for (const dependency of (task.dependencies || [])) visitTask(String(dependency));
      visiting.delete(id);
      visited.add(id);
    }
    for (const id of ids) visitTask(id);

    const c = mission.constraints || {};
    requireFinite(c.reserveWh, 'constraints.reserveWh', 0);
    requireFinite(c.maxCumulativeRisk, 'constraints.maxCumulativeRisk', 0);
    if (!(Number.isFinite(c.minSafeTerminalProbability) &&
      c.minSafeTerminalProbability >= 0 && c.minSafeTerminalProbability <= 1)) {
      throw new TypeError('constraints.minSafeTerminalProbability must be between 0 and 1');
    }
    if (c.deadlineSec != null) requireFinite(c.deadlineSec, 'constraints.deadlineSec', 0);
    if (c.informationBudget) {
      requireFinite(c.informationBudget.maxEnergyWh, 'informationBudget.maxEnergyWh', 0);
      requireFinite(c.informationBudget.maxTimeSec, 'informationBudget.maxTimeSec', 0);
    }
    return { taskIds: ids, requiredTasks: mission.tasks.filter(t => t.required), totalPriority: totalPriority };
  }

  function validateForecast(action, referenceScenarios) {
    if (!action || !action.id || !ACTION_TYPES.has(action.type)) {
      throw new TypeError('Each action needs a unique id and a supported action type');
    }
    if (!Array.isArray(action.outcomes) || action.outcomes.length === 0) {
      throw new TypeError('Action ' + action.id + ' needs forecast outcomes');
    }
    const ids = new Set();
    let mass = 0;
    const byId = new Map();
    for (const item of action.outcomes) {
      if (!item || item.scenarioId == null || ids.has(String(item.scenarioId))) {
        throw new TypeError('Action outcomes need unique scenario IDs');
      }
      if (!(Number.isFinite(item.probability) && item.probability >= 0)) {
        throw new TypeError('Scenario probabilities must be finite and non-negative');
      }
      if (!item.outcome || typeof item.outcome !== 'object') {
        throw new TypeError('Each forecast outcome needs an outcome object');
      }
      ids.add(String(item.scenarioId));
      mass += item.probability;
      byId.set(String(item.scenarioId), item);
    }
    if (Math.abs(mass - 1) > 1e-9) {
      throw new RangeError('Scenario probabilities for action ' + action.id + ' must sum to one');
    }

    if (referenceScenarios) {
      if (ids.size !== referenceScenarios.size) {
        throw new Error('All actions must use the same matched scenario set');
      }
      for (const [id, probability] of referenceScenarios.entries()) {
        const outcome = byId.get(id);
        if (!outcome || Math.abs(outcome.probability - probability) > 1e-9) {
          throw new Error('Actions do not share identical scenario probabilities');
        }
      }
    }
    return byId;
  }

  function assessOutcome(outcome, mission, state, taskIds) {
    const reasons = [];
    const c = mission.constraints;
    const energyUsedWh = requireFinite(outcome.energyUsedWh, 'outcome.energyUsedWh', 0);
    const timeUsedSec = requireFinite(outcome.timeUsedSec, 'outcome.timeUsedSec', 0);
    const endingBatteryWh = requireFinite(outcome.endingBatteryWh, 'outcome.endingBatteryWh', 0);
    const cumulativeRisk = requireFinite(outcome.cumulativeRisk, 'outcome.cumulativeRisk', 0);
    const initialRisk = requireFinite(state.cumulativeRisk == null ? 0 : state.cumulativeRisk, 'state.cumulativeRisk', 0);
    const completed = new Set((outcome.completedTaskIds || []).map(String));

    for (const id of completed) {
      if (!taskIds.has(id)) reasons.push('UNKNOWN_COMPLETED_TASK:' + id);
    }
    if (Math.abs((state.batteryWh - energyUsedWh) - endingBatteryWh) > 1e-6) {
      reasons.push('BATTERY_ACCOUNTING_MISMATCH');
    }
    if (cumulativeRisk + 1e-12 < initialRisk) reasons.push('CUMULATIVE_RISK_DECREASED');
    const forbidden = new Set((c.forbiddenRegions || []).map(String));
    for (const region of (outcome.enteredRegions || []).map(String)) {
      if (forbidden.has(region)) reasons.push('FORBIDDEN_REGION_ENTRY:' + region);
    }
    if (Array.isArray(outcome.safetyViolations) && outcome.safetyViolations.length) {
      for (const violation of outcome.safetyViolations) reasons.push('HARD_SAFETY:' + String(violation));
    }
    if (outcome.enteredForbiddenRegion) reasons.push('FORBIDDEN_REGION_ENTRY');
    if (endingBatteryWh < c.reserveWh - 1e-9) reasons.push('BATTERY_RESERVE_BREACH');
    if (cumulativeRisk > c.maxCumulativeRisk + 1e-12) reasons.push('CUMULATIVE_RISK_LIMIT');
    if (c.deadlineSec != null && state.elapsedTimeSec + timeUsedSec > c.deadlineSec + 1e-9) {
      reasons.push('MISSION_DEADLINE_EXCEEDED');
    }
    if (outcome.terminalSafe !== true && outcome.terminalSafe !== false) {
      reasons.push('MISSING_TERMINAL_SAFETY_ASSESSMENT');
    }

    const taskMap = new Map(mission.tasks.map(task => [String(task.id), task]));
    for (const id of completed) {
      const task = taskMap.get(id);
      if (!task) continue;
      for (const dependency of (task.dependencies || [])) {
        if (!completed.has(String(dependency))) {
          reasons.push('TASK_DEPENDENCY_UNSATISFIED:' + id + ':' + String(dependency));
        }
      }
    }
    const requiredComplete = mission.tasks.filter(t => t.required)
      .every(t => completed.has(String(t.id)));
    const missionCompleted = requiredComplete &&
      outcome.terminalNode === mission.goalNode && outcome.terminalSafe === true;

    let taskPriorityScore = 0;
    for (const task of mission.tasks) {
      if (completed.has(String(task.id)) &&
        (task.dependencies || []).every(dependency => completed.has(String(dependency)))) {
        taskPriorityScore += task.priority;
      }
    }
    taskPriorityScore /= mission.tasks.reduce((sum, task) => sum + task.priority, 0);

    return {
      admissible: reasons.length === 0,
      rejectionReasons: reasons,
      missionCompleted: missionCompleted,
      taskPriorityScore: taskPriorityScore,
      terminalSafe: outcome.terminalSafe === true,
      energyUsedWh: energyUsedWh,
      timeUsedSec: timeUsedSec,
      endingBatteryWh: endingBatteryWh,
      cumulativeRisk: cumulativeRisk,
      informationEntropyReductionBits: Number.isFinite(outcome.entropyBeforeBits) &&
        Number.isFinite(outcome.entropyAfterBits)
        ? outcome.entropyBeforeBits - outcome.entropyAfterBits : null,
      informationEnergyCostWh: Number.isFinite(outcome.informationEnergyCostWh)
        ? outcome.informationEnergyCostWh : null,
      informationTimeCostSec: Number.isFinite(outcome.informationTimeCostSec)
        ? outcome.informationTimeCostSec : null
    };
  }

  function weightedMean(rows, field) {
    return rows.reduce((sum, row) => sum + row.probability * row.metrics[field], 0);
  }

  function evaluateAction(action, mission, state, taskIds, outcomeMap) {
    const rows = [];
    const rejectionReasons = [];
    for (const [scenarioId, item] of outcomeMap.entries()) {
      const metrics = assessOutcome(item.outcome, mission, state, taskIds);
      rows.push({ scenarioId: scenarioId, probability: item.probability, metrics: metrics });
      if (!metrics.admissible) {
        rejectionReasons.push({
          scenarioId: scenarioId,
          reasons: metrics.rejectionReasons
        });
      }
    }
    const completionProbability = rows.reduce(function (sum, row) {
      return sum + (row.metrics.missionCompleted ? row.probability : 0);
    }, 0);
    const safeTerminalProbability = rows.reduce(function (sum, row) {
      return sum + (row.metrics.terminalSafe ? row.probability : 0);
    }, 0);
    const taskPriorityScore = weightedMean(rows, 'taskPriorityScore');
    const expectedEnergyWh = weightedMean(rows, 'energyUsedWh');
    const expectedTimeSec = weightedMean(rows, 'timeUsedSec');
    const expectedEndingBatteryWh = weightedMean(rows, 'endingBatteryWh');
    const expectedCumulativeRisk = weightedMean(rows, 'cumulativeRisk');

    let expectedEntropyReductionBits = null;
    if (action.type === 'gather_information') {
      const entropyRows = rows.filter(row => Number.isFinite(row.metrics.informationEntropyReductionBits));
      const informationCostRows = rows.filter(row =>
        Number.isFinite(row.metrics.informationEnergyCostWh) &&
        Number.isFinite(row.metrics.informationTimeCostSec));
      if (informationCostRows.length !== rows.length) {
        rejectionReasons.push({ scenarioId: '*', reasons: ['MISSING_INFORMATION_COST_ESTIMATE'] });
      }
      if (entropyRows.length !== rows.length) {
        rejectionReasons.push({ scenarioId: '*', reasons: ['MISSING_INFORMATION_ENTROPY_ESTIMATE'] });
      } else {
        expectedEntropyReductionBits = entropyRows.reduce(function (sum, row) {
          return sum + row.probability * row.metrics.informationEntropyReductionBits;
        }, 0);
        if (expectedEntropyReductionBits <= 0) {
          rejectionReasons.push({ scenarioId: '*', reasons: ['NO_EXPECTED_INFORMATION_GAIN'] });
        }
      }
      const budget = mission.constraints.informationBudget;
      if (!budget) {
        rejectionReasons.push({ scenarioId: '*', reasons: ['NO_DECLARED_INFORMATION_BUDGET'] });
      } else {
        const worstEnergy = informationCostRows.length === rows.length
          ? Math.max.apply(null, rows.map(row => row.metrics.informationEnergyCostWh)) : Infinity;
        const worstTime = informationCostRows.length === rows.length
          ? Math.max.apply(null, rows.map(row => row.metrics.informationTimeCostSec)) : Infinity;
        if (worstEnergy > budget.maxEnergyWh + 1e-9) {
          rejectionReasons.push({ scenarioId: '*', reasons: ['INFORMATION_ENERGY_BUDGET_EXCEEDED'] });
        }
        if (worstTime > budget.maxTimeSec + 1e-9) {
          rejectionReasons.push({ scenarioId: '*', reasons: ['INFORMATION_TIME_BUDGET_EXCEEDED'] });
        }
      }
    }

    if (safeTerminalProbability < mission.constraints.minSafeTerminalProbability - 1e-9) {
      rejectionReasons.push({
        scenarioId: '*',
        reasons: ['SAFE_TERMINAL_PROBABILITY_BELOW_THRESHOLD']
      });
    }
    if (action.type === 'wait' && action.safeToWait !== true) {
      rejectionReasons.push({ scenarioId: '*', reasons: ['WAIT_NOT_DECLARED_SAFE'] });
    }

    return {
      id: action.id,
      type: action.type,
      admissible: rejectionReasons.length === 0,
      rejectionReasons: rejectionReasons,
      completionProbability: completionProbability,
      taskPriorityScore: taskPriorityScore,
      safeTerminalProbability: safeTerminalProbability,
      expectedEnergyWh: expectedEnergyWh,
      expectedTimeSec: expectedTimeSec,
      expectedEndingBatteryWh: expectedEndingBatteryWh,
      expectedCumulativeRisk: expectedCumulativeRisk,
      expectedEntropyReductionBits: expectedEntropyReductionBits,
      scenarioMetrics: rows
    };
  }

  function compareActions(a, b) {
    const eps = 1e-9;
    if (Math.abs(a.completionProbability - b.completionProbability) > eps) {
      return b.completionProbability - a.completionProbability;
    }
    if (Math.abs(a.taskPriorityScore - b.taskPriorityScore) > eps) {
      return b.taskPriorityScore - a.taskPriorityScore;
    }
    if (Math.abs(a.safeTerminalProbability - b.safeTerminalProbability) > eps) {
      return b.safeTerminalProbability - a.safeTerminalProbability;
    }
    if (Math.abs(a.expectedEndingBatteryWh - b.expectedEndingBatteryWh) > eps) {
      return b.expectedEndingBatteryWh - a.expectedEndingBatteryWh;
    }
    if (Math.abs(a.expectedTimeSec - b.expectedTimeSec) > eps) {
      return a.expectedTimeSec - b.expectedTimeSec;
    }
    if (Math.abs(a.expectedEnergyWh - b.expectedEnergyWh) > eps) {
      return a.expectedEnergyWh - b.expectedEnergyWh;
    }
    return a.id.localeCompare(b.id);
  }

  function evaluateDecision(input) {
    const args = input || {};
    const mission = args.mission;
    const state = args.state || {};
    const actions = args.actions || [];
    const forecasts = args.forecasts || {};
    const validated = validateMission(mission);
    if (forecasts.source !== 'planner_belief') {
      throw new Error('Forecasts must be explicitly labelled planner_belief; hidden truth is evaluator-only');
    }
    requireFinite(state.batteryWh, 'state.batteryWh', 0);
    requireFinite(state.elapsedTimeSec == null ? 0 : state.elapsedTimeSec, 'state.elapsedTimeSec', 0);
    if (!Array.isArray(actions) || actions.length === 0) throw new TypeError('At least one candidate action is required');

    const ids = new Set();
    let referenceScenarios = null;
    const evaluated = [];
    for (const action of actions) {
      if (ids.has(action.id)) throw new Error('Action IDs must be unique');
      ids.add(action.id);
      const outcomeMap = validateForecast(action, referenceScenarios);
      if (!referenceScenarios) {
        referenceScenarios = new Map();
        for (const [id, item] of outcomeMap.entries()) referenceScenarios.set(id, item.probability);
      }
      evaluated.push(evaluateAction(action, mission, state, validated.taskIds, outcomeMap));
    }

    const baseline = evaluated.filter(a => a.admissible && a.type !== 'gather_information')
      .sort(compareActions)[0] || null;
    for (const action of evaluated.filter(a => a.type === 'gather_information')) {
      const delta = baseline ? {
        completionProbability: action.completionProbability - baseline.completionProbability,
        taskPriorityScore: action.taskPriorityScore - baseline.taskPriorityScore,
        safeTerminalProbability: action.safeTerminalProbability - baseline.safeTerminalProbability,
        energyCostWh: action.expectedEnergyWh - baseline.expectedEnergyWh,
        timeCostSec: action.expectedTimeSec - baseline.expectedTimeSec
      } : null;
      // Use the same lexicographic mission/resource ordering as action selection.
      // This allows sensing to qualify when it improves safe resource margin or cost
      // without inventing a universal scalar utility.
      const improves = delta && compareActions(action, baseline) < -1e-9;
      action.valueOfInformation = {
        comparableBaselineActionId: baseline ? baseline.id : null,
        deltas: delta,
        worthwhile: Boolean(action.admissible && improves &&
          action.expectedEntropyReductionBits > 0)
      };
      if (!action.valueOfInformation.worthwhile) {
        action.admissible = false;
        action.rejectionReasons.push({
          scenarioId: '*',
          reasons: [baseline ? 'INFORMATION_DOES_NOT_IMPROVE_MISSION_OUTCOME' : 'NO_ADMISSIBLE_NON_INFORMATION_BASELINE']
        });
      }
    }

    const ranked = evaluated.filter(a => a.admissible).sort(compareActions);
    const chosen = ranked[0] || null;
    const decisionLog = {
      missionId: mission.id,
      currentNode: state.currentNode == null ? null : state.currentNode,
      batteryWh: state.batteryWh,
      elapsedTimeSec: state.elapsedTimeSec || 0,
      forecastSource: forecasts.source,
      scenarioIds: Array.from(referenceScenarios.keys()),
      evaluatedActions: evaluated.map(function (a) {
        return {
          id: a.id,
          type: a.type,
          admissible: a.admissible,
          rejectionReasons: a.rejectionReasons,
          completionProbability: a.completionProbability,
          taskPriorityScore: a.taskPriorityScore,
          safeTerminalProbability: a.safeTerminalProbability,
          valueOfInformation: a.valueOfInformation || null
        };
      }),
      selectedActionId: chosen ? chosen.id : null,
      selectedActionType: chosen ? chosen.type : null,
      selectionRule: 'hard constraints, then mission completion, declared task priority, safe-terminal probability, remaining battery, time, energy',
      outcome: chosen ? 'ACTION_SELECTED' : 'NO_ADMISSIBLE_ACTION'
    };

    return {
      selectedAction: chosen,
      rankedActions: ranked,
      evaluatedActions: evaluated,
      decisionLog: decisionLog
    };
  }

  return {
    evaluateDecision: evaluateDecision,
    validateMission: validateMission
  };
});
