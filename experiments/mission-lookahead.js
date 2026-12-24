// Experimental two-stage mission planner. Not yet integrated into the live simulator.
// Input scenarios are forecasts available at decision time, NOT hidden truth.
// Each scenario: { probability, edges: [{from,to,energyWh,cost,closed?}] }.
// Assumes the scenario is fully revealed after the first edge. This is an
// optimistic recourse model, not a calibrated guarantee or a POMDP solution.
(function(root) {
  const EPS = 1e-9;
  function continuation(edges, start, goal, budget) {
    if (start === goal) return { feasible: true, cost: 0 };
    const out = new Map();
    for (const e of edges) {
      if (e.closed) continue;
      if (!out.has(e.from)) out.set(e.from, []);
      out.get(e.from).push(e);
    }
    let best = Infinity;
    function visit(node, energy, cost, seen) {
      if (node === goal) { best = Math.min(best, cost); return; }
      if (cost >= best) return;
      for (const e of out.get(node) || []) {
        if (seen.has(e.to) || energy + e.energyWh > budget + EPS) continue;
        seen.add(e.to);
        visit(e.to, energy + e.energyWh, cost + e.cost, seen);
        seen.delete(e.to);
      }
    }
    visit(start, 0, 0, new Set([start]));
    return { feasible: Number.isFinite(best), cost: best };
  }
  function plan({start, goal, batteryWh, firstEdges, scenarios}) {
    if (!Number.isFinite(batteryWh) || batteryWh < 0 || !scenarios.length)
      throw new Error('Invalid budget or empty forecast');
    const validEdge = e => e && Number.isFinite(e.energyWh) && e.energyWh >= 0 &&
      Number.isFinite(e.cost) && e.cost >= 0 && e.from != null && e.to != null;
    if (!firstEdges.every(validEdge) || scenarios.some(s =>
      !Number.isFinite(s.probability) || s.probability < 0 ||
      !Array.isArray(s.edges) || !s.edges.every(validEdge)))
      throw new Error('Invalid forecast or edge');
    const mass = scenarios.reduce((a,s) => a+s.probability,0);
    if (Math.abs(mass-1)>EPS) throw new Error('Scenario probabilities must sum to one');
    if (start === goal) return {status:'COMPLETED', candidates:[]};
    const candidates = [];
    for (const e of firstEdges) {
      if (e.from !== start || e.closed || e.energyWh > batteryWh+EPS) continue;
      let success = 0, costMass = 0;
      for (const s of scenarios) {
        if (!s.probability) continue;
        const r = continuation(s.edges,e.to,goal,batteryWh-e.energyWh);
        if (r.feasible) {
          success += s.probability;
          costMass += s.probability*(e.cost+r.cost);
        }
      }
      candidates.push({edge:e, completionProbability:success,
        conditionalCost:success>0?costMass/success:Infinity});
    }
    // Lexicographic: maximize forecast mission completion, then minimize
    // cost conditional on completion. No action is claimed safe if p=0.
    candidates.sort((a,b) => b.completionProbability-a.completionProbability ||
      a.conditionalCost-b.conditionalCost);
    const best=candidates[0];
    return {status:best && best.completionProbability>0?'PLAN':'NO_FORECAST_COMPLETION',
      edge:best && best.completionProbability>0?best.edge:null,candidates};
  }
  const api={plan,continuation};
  if (typeof module !== 'undefined' && module.exports) module.exports=api;
  else root.ARROLookahead=api;
})(typeof globalThis !== 'undefined'?globalThis:this);
