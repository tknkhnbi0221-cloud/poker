const {solve,classes,R}=require('./steal_cfr.js');const fs=require('fs');
const nm=([x,y])=>`(${R[y]} ${R[x]})`;
for(const BD of [13,11]){const M=JSON.parse(fs.readFileSync(`mat_4_${BD}.json`));
 const wS=classes.map((_,i)=>M.W[i].reduce((a,b)=>a+b,0)),wB=classes.map((_,j)=>M.W.reduce((a,row)=>a+row[j],0));const tot=a=>a.reduce((x,y)=>x+y,0);
 for(const r of [0.75,0.65,0.55]){const res=solve(M,{a:.25,b:.25,S:1,r,iters:3000});
  const steal=tot(classes.map((_,i)=>wS[i]*res.s0[i][1]))/tot(wS);
  const def=tot(classes.map((_,j)=>wB[j]*(1-res.b0[j][0])))/tot(wB);
  const top=classes.map((c,j)=>[c,1-res.b0[j][0]]).filter(([c,p])=>p>0.5).map(([c])=>nm(c));
  const sf=classes.map((c,i)=>[c,res.s0[i][0]]).filter(([c,p])=>p>0.5).length;
  console.log(`BI ${R[BD]} r=${r}: steal ${(steal*100).toFixed(0)}% (fold classes ${sf}) defend ${(def*100).toFixed(0)}% :: ${top.join(' ')}`);
 }}
