// Simplified HU equilibrium for a Razz 3rd-street steal vs bring-in defense.
// Spot: folds to the last low door (stealer, door SD); only the bring-in (door BD) is behind.
// Stealer: fold / complete. Bring-in: fold / call / raise (2-bet). Stealer vs raise: fold / call.
// After 3rd street the hand is settled by showdown equity; the bring-in realizes r x its equity.
const {key}=require('./razzsim.js');
const R=['','A','2','3','4','5','6','7','8','9','T','J','Q','K'];
function rnd(n){return Math.floor(Math.random()*n)}
const classes=[];for(let x=1;x<=13;x++)for(let y=x;y<=13;y++)classes.push([x,y]);
function counts(removed){const c=new Array(14).fill(4);c[0]=0;for(const r of removed)c[r]--;return c}
function wPair(c,[x,y]){return x===y?c[x]*(c[x]-1)/2:c[x]*c[y]}
function equity(sh,bh,trials){
  const c=counts([...sh,...bh]);const deck=[];for(let r=1;r<=13;r++)for(let k=0;k<c[r];k++)deck.push(r);
  let w=0;
  for(let t=0;t<trials;t++){
    const d=deck.slice();const dr=()=>d.splice(rnd(d.length),1)[0];
    const a=key([...sh,dr(),dr(),dr(),dr()]),b=key([...bh,dr(),dr(),dr(),dr()]);
    w+=a<b?1:a===b?.5:0;
  }
  return w/trials;
}
function buildMatrix(SD,BD,trials){
  const n=classes.length,E=[],W=[];
  for(let i=0;i<n;i++){E.push(new Float64Array(n));W.push(new Float64Array(n))}
  for(let i=0;i<n;i++){
    const cs=counts([SD,BD]),ws=wPair(cs,classes[i]);
    for(let j=0;j<n;j++){
      if(ws<=0){continue}
      const cb=counts([SD,BD,...classes[i]]),wb=wPair(cb,classes[j]);
      if(wb<=0)continue;
      W[i][j]=ws*wb;
      E[i][j]=equity([SD,...classes[i]],[BD,...classes[j]],trials);
    }
  }
  return {E,W};
}
function solve({E,W},{a,b,S,r,D=5*a,iters=3000}){
  const n=classes.length;
  // regret / strategy-sum tables
  const mk=k=>({reg:Array.from({length:n},()=>new Float64Array(k)),sum:Array.from({length:n},()=>new Float64Array(k))});
  const S0=mk(2),S1=mk(2),B0=mk(3);
  const strat=(t,i)=>{const g=t.reg[i],k=g.length;let s=0;const p=new Float64Array(k);for(let a=0;a<k;a++){p[a]=Math.max(g[a],0);s+=p[a]}for(let a=0;a<k;a++)p[a]=s>0?p[a]/s:1/k;return p};
  const ev=(e,pot,cS)=>{const eb=(1-e)*r;return pot*(1-eb)-cS}; // stealer util at showdown
  for(let it=1;it<=iters;it++){
    const ps0=classes.map((_,i)=>strat(S0,i)),ps1=classes.map((_,i)=>strat(S1,i)),pb=classes.map((_,j)=>strat(B0,j));
    const rS0=Array.from({length:n},()=>new Float64Array(2)),rS1=Array.from({length:n},()=>new Float64Array(2)),rB=Array.from({length:n},()=>new Float64Array(3));
    for(let i=0;i<n;i++)for(let j=0;j<n;j++){
      const w=W[i][j];if(!w)continue;const e=E[i][j];
      // stealer utilities (bring-in util = D - stealerUtil  ... constant-sum: uS+uB = D)
      const uFold=-a;
      const uBF=D+a+b, uCall=ev(e,D+2*a+2*S,a+S);
      const uRF=-(a+S), uRC=ev(e,D+2*a+4*S,a+2*S);
      const s1=ps1[i],q=pb[j];
      const uRaise=s1[0]*uRF+s1[1]*uRC;
      const uComp=q[0]*uBF+q[1]*uCall+q[2]*uRaise;
      const s0=ps0[i],uS=s0[0]*uFold+s0[1]*uComp;
      // stealer regrets (weighted by bring-in reach = w)
      rS0[i][0]+=w*(uFold-uS);rS0[i][1]+=w*(uComp-uS);
      const reachS1=w*s0[1]*q[2];rS1[i][0]+=reachS1*(uRF-uRaise);rS1[i][1]+=reachS1*(uRC-uRaise);
      // bring-in utilities = D - stealer util
      const reachB=w*s0[1],vB=[D-uBF,D-uCall,D-uRaise],vBs=q[0]*vB[0]+q[1]*vB[1]+q[2]*vB[2];
      for(let k=0;k<3;k++)rB[j][k]+=reachB*(vB[k]-vBs);
    }
    const upd=(t,rr,ps,reachFn)=>{for(let i=0;i<n;i++)for(let k=0;k<rr[i].length;k++){t.reg[i][k]=Math.max(t.reg[i][k]+rr[i][k],0);t.sum[i][k]+=it*ps[i][k]}};
    upd(S0,rS0,ps0);upd(S1,rS1,ps1);upd(B0,rB,pb);
  }
  const avg=t=>t.sum.map(s=>{const z=s.reduce((x,y)=>x+y,0);return Array.from(s,v=>z?v/z:0)});
  return {s0:avg(S0),s1:avg(S1),b0:avg(B0)};
}
module.exports={buildMatrix,solve,classes,R};
if(require.main===module){
  const fs=require('fs');
  const SD=4;const out={};
  for(const BD of [13,11]){
    const t0=Date.now();const M=buildMatrix(SD,BD,+process.argv[2]||1500);
    fs.writeFileSync(`mat_${SD}_${BD}.json`,JSON.stringify({E:M.E.map(r=>Array.from(r)),W:M.W.map(r=>Array.from(r))}));
    console.log('matrix',SD,BD,((Date.now()-t0)/1000).toFixed(0)+'s');
  }
}
