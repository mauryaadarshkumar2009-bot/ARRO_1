// Run: node experiments/full-map-pilot.js (from repository root).
// Extract the simulator's actual graph and solver code; no browser UI required.
const fs = require('node:fs');
const { performance } = require('node:perf_hooks');
const s = fs.readFileSync('ARRO-simulator.html','utf8');
const a=s.indexOf('(() => {',s.indexOf('<script>')+8);
const b=s.indexOf('// 4. PRECOMPUTE'), c=s.indexOf('class MinHeap'), d=s.indexOf('// 7. FORGIVING');
if ([a,b,c,d].some(x=>x<0)) throw Error('Simulator markers changed');
const code=s.slice(a,b)+s.slice(c,d);
const {runHeadlessTrial}=new Function('performance','return '+code+'; return {runHeadlessTrial}; })();')(performance);
const strategies=['reactive_rcsp_fixed','reactive_rcsp_adaptive','experimental_forecast'];
const counts=Object.fromEntries(strategies.map(s=>[s,{}]));
const paired={};
for(let seed=1;seed<=100;seed++){
 const completed=[];
 for(const strategy of strategies){
  const r=runHeadlessTrial({seed,strategy,start:0,target:95,mission:'balanced',battery0:32,maxPFail:0.35,userClosed:new Set()});
  counts[strategy][r.status]=(counts[strategy][r.status]||0)+1;
  completed.push(r.status==='COMPLETED');
 }
 const key=Number(completed[0])+''+Number(completed[2]);
 paired[key]=(paired[key]||0)+1;
}
console.log(JSON.stringify({counts,paired},null,2));
