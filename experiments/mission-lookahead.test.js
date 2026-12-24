// Run with: node experiments/mission-lookahead.test.js
const assert = require('node:assert/strict');
const {plan} = require('./mission-lookahead.js');
const e=(from,to,energyWh,cost=1,closed=false)=>({from,to,energyWh,cost,closed});
const fast=e('S','A',2), safe=e('S','B',3);
const scenarios=[
 {probability:.5,edges:[e('A','G',2,1,true),e('B','G',2)]},
 {probability:.5,edges:[e('A','G',2),e('B','G',2)]}
];
const run=batteryWh=>plan({start:'S',goal:'G',batteryWh,firstEdges:[fast,safe],scenarios});
assert.equal(run(5).edge,safe);
assert.equal(run(5).candidates[0].completionProbability,1);
assert.equal(run(3).status,'NO_FORECAST_COMPLETION');
assert.equal(run(4).edge,fast);
assert.equal(run(4).candidates[0].completionProbability,.5);
assert.throws(()=>plan({start:'S',goal:'G',batteryWh:5,firstEdges:[fast],scenarios:[{probability:.3,edges:[]}]}));
assert.equal(plan({start:'G',goal:'G',batteryWh:0,firstEdges:[],scenarios}).status,'COMPLETED');
console.log('Lookahead prototype tests passed');
