const {solve,classes,R}=require('./steal_cfr.js');const fs=require('fs');
const nm=([x,y])=>`(${R[y]} ${R[x]})`;
const lowish=([x,y])=>Math.max(x,y);
for(const BD of [13,11]){
  const M=JSON.parse(fs.readFileSync(`mat_4_${BD}.json`));
  for(const [lab,st] of [['トーナメント(ante=SB/4, BI=SB/4)',{a:.25,b:.25,S:1}],['キャッシュ(ante=SB/10, BI=SB/3)',{a:.1,b:1/3,S:1}]]){
    for(const r of [1.0,0.85]){
      const res=solve(M,{...st,r,iters:3000});
      // aggregate frequencies weighted by marginal combos
      const n=classes.length;const wS=classes.map((_,i)=>M.W[i].reduce((a,b)=>a+b,0)),wB=classes.map((_,j)=>M.W.reduce((a,row)=>a+row[j],0));
      const tot=a=>a.reduce((x,y)=>x+y,0);
      const steal=tot(classes.map((_,i)=>wS[i]*res.s0[i][1]))/tot(wS);
      // bring-in action frequencies (unconditional on stealer completing)
      const bf=[0,1,2].map(k=>tot(classes.map((_,j)=>wB[j]*res.b0[j][k]))/tot(wB));
      const s1call=tot(classes.map((_,i)=>wS[i]*res.s0[i][1]*res.s1[i][1]))/tot(classes.map((_,i)=>wS[i]*res.s0[i][1]));
      console.log(`\n== BIドア ${R[BD]} / ${lab} / BI実現率 ${r}`);
      console.log(`スチール頻度 ${(steal*100).toFixed(1)}% | BI: fold ${(bf[0]*100).toFixed(1)}% call ${(bf[1]*100).toFixed(1)}% raise ${(bf[2]*100).toFixed(1)}% | 3ベットされた時のコール ${(s1call*100).toFixed(0)}%`);
      // which stealer hands fold (>50%)
      const sf=classes.map((c,i)=>[c,res.s0[i][0]]).filter(([c,p])=>p>0.5).map(([c,p])=>nm(c)+(p<0.95?`${Math.round(p*100)}%`:''));
      console.log('スチールで降りる伏せ札:',sf.join(' ')||'なし');
      const bd=classes.map((c,j)=>[c,res.b0[j]]).filter(([c,p])=>p[0]<0.5).map(([c,p])=>nm(c)+(p[2]>0.5?'R':'')+(p[0]>0.05?`(f${Math.round(p[0]*100)})`:''));
      console.log('BIが守る伏せ札（R=3ベット）:',bd.join(' '));
    }
  }
}
