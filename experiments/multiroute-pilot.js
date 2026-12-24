// Run from repository root: node experiments/multiroute-pilot.js
const fs=require('node:fs'), {performance}=require('node:perf_hooks');
const s=fs.readFileSync('ARRO-simulator.html','utf8');
const code=s.slice(s.indexOf('(() => {',s.indexOf('<script>')+8),s.indexOf('// 4. PRECOMPUTE'))+s.slice(s.indexOf('class MinHeap'),s.indexOf('// 7. FORGIVING'));
const {runHeadlessTrial}=new Function('performance','return '+code+'; return {runHeadlessTrial}; })();')(performance);
for(const [start,target] of [[0,95],[12,83],[24,71]])for(const battery0 of [24,32,40]){
 const counts={},paired={};
 for(let seed=101;seed<=120;seed++){
  const v=[];
  for(const strategy of ['reactive_rcsp_fixed','reactive_rcsp_adaptive','experimental_forecast']){
   const z=runHeadlessTrial({seed,strategy,start,target,mission:'balanced',battery0,maxPFail:.35,userClosed:new Set()});
   counts[strategy]??={};counts[strategy][z.status]=(counts[strategy][z.status]||0)+1;v.push(z.status==='COMPLETED');
  }
  const k=Number(v[0])+''+Number(v[2]);paired[k]=(paired[k]||0)+1;
 }
 console.log(JSON.stringify({start,target,battery0,counts,paired}));
}
