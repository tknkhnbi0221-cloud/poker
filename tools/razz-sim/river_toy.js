// Validation: clairvoyance game. P0 has nuts (fraction x) or air; P1 always a bluff-catcher
// (beats air, loses to nuts). Theory (P1 checks back when checked to; bet B=1, pot P):
//   P0 bets all nuts and bluffs air so that bluffs/value = B/(P+B); P1 calls P/(P+B).
const {solve}=require('./river.js');
for(const [P,x] of [[4,0.3],[6,0.5],[2,0.2]]){
  const G={n0:2,n1:1,W:[[x],[1-x]],S:[[1],[0]]};
  const r=solve(G,{P,iters:3000});
  const ac=r.root.acts,bet=ac.indexOf('bet');
  const nutsBet=r.avg(r.root,0)[bet],airBet=r.avg(r.root,1)[bet];
  const fb=r.root.kids[bet],call=r.avg(fb,0)[fb.acts.indexOf('call')];
  const ratio=(1-x)*airBet/(x*nutsBet);
  console.log(`P=${P} x=${x}: nuts bet ${(nutsBet*100).toFixed(1)}% | bluff:value ${ratio.toFixed(3)} (理論 ${(1/(P+1)).toFixed(3)}) | call ${(call*100).toFixed(1)}% (理論 ${(P/(P+1)*100).toFixed(1)}%) | expl ${r.exploit.expl.toExponential(1)}`);
}
