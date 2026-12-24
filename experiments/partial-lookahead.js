// Experimental two-stage planner with partial observation. Not live-integrated.
// Forecast scenarios share an observation key after the first action. The
// continuation must be the SAME path for all scenarios in each group.
// Nonnegative costs/energy, directed graph, simple paths, no hazard failures.
(function(root){
const EPS=1e-9;
function plan({start,goal,batteryWh,firstEdges,scenarios,maxPaths=10000}){
 const valid=e=>e&&e.from!=null&&e.to!=null&&Number.isFinite(e.energyWh)&&e.energyWh>=0&&Number.isFinite(e.cost)&&e.cost>=0;
 if(!Number.isFinite(batteryWh)||batteryWh<0||!Number.isInteger(maxPaths)||maxPaths<1||!Array.isArray(firstEdges)||!firstEdges.every(valid)||!Array.isArray(scenarios)||!scenarios.length||scenarios.some(s=>!Number.isFinite(s.probability)||s.probability<0||!Array.isArray(s.edges)||!s.edges.every(valid)))throw Error('Invalid input');
 if(Math.abs(scenarios.reduce((a,s)=>a+s.probability,0)-1)>EPS)throw Error('Invalid probability mass');
 if(start===goal)return {status:'COMPLETED',candidates:[]};
 let examined=0, limited=false;
 const candidates=[];
 for(const first of firstEdges){
  if(first.from!==start||first.closed||first.energyWh>batteryWh+EPS)continue;
  const groups=new Map();
  for(const s of scenarios){if(!s.probability)continue;
   // Observation is a forecast of what is actually observed after THIS action.
   // Missing key means no information; never silently reveal scenario identity.
   const key=s.observations?.[first.dirKey??first.to]??'unobserved';
   if(!groups.has(key))groups.set(key,[]);groups.get(key).push(s);
  }
  let success=0,costMass=0;
  for(const group of groups.values()){
   const adj=new Map();
   // Enumerate paths from union of directed edges; match by stable edge ID.
   const ids=new Set();
   for(const s of group)for(const e of s.edges){
    const id=e.dirKey??JSON.stringify([e.from,e.to]);
    if(ids.has(id))continue;ids.add(id);
    if(!adj.has(e.from))adj.set(e.from,[]);adj.get(e.from).push({id,to:e.to});
   }
   const maps=group.map(s=>new Map(s.edges.map(e=>[e.dirKey??JSON.stringify([e.from,e.to]),e])));
   let bestP=0,bestCost=Infinity;
   function visit(node,path,seen){
    if(limited)return;
    if(node===goal){
     if(++examined>maxPaths){limited=true;return;}
     let p=0,c=0;
     group.forEach((s,i)=>{let en=first.energyWh,co=first.cost;
      for(const id of path){const e=maps[i].get(id);if(!e||e.closed)return;en+=e.energyWh;co+=e.cost;}
      if(en<=batteryWh+EPS){p+=s.probability;c+=s.probability*co;}
     });
     if(p>bestP+EPS||(Math.abs(p-bestP)<=EPS&&p>0&&c<bestCost)){bestP=p;bestCost=c;}
     return;
    }
    for(const e of adj.get(node)||[]){if(seen.has(e.to))continue;seen.add(e.to);path.push(e.id);visit(e.to,path,seen);path.pop();seen.delete(e.to);if(limited)break;}
   }
   visit(first.to,[],new Set([start,first.to]));
   if(bestP>0){success+=bestP;costMass+=bestCost;}
   if(limited)break;
  }
  candidates.push({edge:first,completionProbability:success,conditionalCost:success?costMass/success:Infinity});
  if(limited)break;
 }
 if(limited)return {status:'SEARCH_LIMIT',candidates,examined};
 candidates.sort((a,b)=>b.completionProbability-a.completionProbability||a.conditionalCost-b.conditionalCost);
 const best=candidates[0];return {status:best&&best.completionProbability>0?'PLAN':'NO_FORECAST_COMPLETION',edge:best&&best.completionProbability>0?best.edge:null,candidates,examined};
}
const api={plan};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ARROPartialLookahead=api;
})(typeof globalThis!=='undefined'?globalThis:this);
