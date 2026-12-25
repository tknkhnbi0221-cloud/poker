// Razz 4th-7th street solver: external-sampling MCCFR over an abstracted information set.
// Start states come from playing 3rd street (7-max) with a fixed 3rd-street strategy (MCCFR average from mccfr.js).
// Info set = street, own equity bucket (own cards vs the best visible opponent board + random hidden cards),
//            own visible board bucket, best opponent visible board bucket, acting position (first/middle/last),
//            players alive (2 / 3+), bet level this street (0-4), have I already acted this street,
//            3rd-street history: am I the last 3rd-street aggressor, is another live player, did 3rd go to 3 bets or more.
// Bets: 4th = 1 small bet, 5th-7th = 2. Cap 4 bets per street. Best visible board acts first.
// Usage: node late.js <third.json[,..]> <iterations> <tour|cash> <out.json>
const {key}=require('./razzsim.js');
const rnd=k=>Math.floor(Math.random()*k);
const EQB=8,ROLL=+(process.env.ROLL||32);
let memo=new Map();
function qEst(own,oppBoard,left){
  const k=own.slice().sort((a,b)=>a-b).join(',')+'|'+oppBoard.slice().sort((a,b)=>a-b).join(',')+'|'+left;
  let v=memo.get(k);if(v!==undefined)return v;
  const c=new Array(14).fill(4);c[0]=0;for(const r of own)c[r]--;for(const r of oppBoard)c[r]--;
  const deck=[];for(let r=1;r<=13;r++)for(let m=0;m<c[r];m++)deck.push(r);
  const need=left+7-oppBoard.length;let s=0;
  for(let t=0;t<ROLL;t++){for(let m=0;m<need;m++){const z=m+rnd(deck.length-m),tmp=deck[m];deck[m]=deck[z];deck[z]=tmp}
    const a=key(own.concat(deck.slice(0,left))),b=key(oppBoard.concat(deck.slice(left,need)));s+=a<b?1:a===b?.5:0}
  v=s/ROLL;if(memo.size>3e6)memo=new Map();memo.set(k,v);return v;
}
// visible board bucket: 0 = no pair, high <=6 / 1 = 7-8 / 2 = 9-T / 3 = J+ or paired
function bb(cards){const c=new Array(14).fill(0);let paired=false,mx=0;for(const r of cards){c[r]++;if(c[r]>1)paired=true;if(r>mx)mx=r}
  return paired||mx>=11?3:mx>=9?2:mx>=7?1:0}
const boardKey=cs=>key(cs.concat(Array(7-cs.length).fill(13)));

// Late-street game for one start state. alive: seat indices (sorted), cards dealt from rest.
function setup(deal,alive,pot3,rest,ctx){
  const L=alive.length,own=[],board=[];
  for(let x=0;x<L;x++){const p=alive[x];own.push([[deal.door[p],...deal.hole[p]]]);board.push([[deal.door[p]]])}
  // own[x][st-3] = own cards at street st; board likewise
  for(let st=4;st<=7;st++)for(let x=0;x<L;x++){const c=rest[(st-4)*L+x];own[x].push(own[x][st-4].concat(c));board[x].push(st<7?board[x][st-4].concat(c):board[x][st-4])}
  return {L,own,board,pot3,cache:new Map(),aggX:ctx&&ctx.agg>=0?alive.indexOf(ctx.agg):-1,b3:ctx?ctx.bets:1};
}
// per-street facts for player x given the live mask: equity bucket, own board bucket, best opp board bucket, order
function facts(g,st,live,x){
  const ck=st*1024+live*8+x;let f=g.cache.get(ck);if(f)return f;
  const i=st-3;let best=-1,bk=Infinity;
  for(let y=0;y<g.L;y++)if(y!==x&&(live>>y&1)){const kb=boardKey(g.board[y][i]);if(kb<bk){bk=kb;best=y}}
  const q=qEst(g.own[x][i],g.board[best][i],7-st);
  f=[Math.min(EQB-1,Math.floor(q*EQB)),bb(g.board[x][i]),bb(g.board[best][i])];g.cache.set(ck,f);return f;
}
function order(g,st,live){ // best visible board first, then seat order
  const idx=[];for(let x=0;x<g.L;x++)if(live>>x&1)idx.push(x);
  let f=0,bk=Infinity;idx.forEach((x,t)=>{const kb=boardKey(g.board[x][st-3]);if(kb<bk){bk=kb;f=t}});
  return idx.slice(f).concat(idx.slice(0,f));
}
const pc=m=>{let n=0;for(;m;m&=m-1)n++;return n};
function makeLate(){
  const tables=new Map();
  const getT=(kk,n)=>{let t=tables.get(kk);if(!t){t={reg:new Float64Array(n),sum:new Float64Array(n)};tables.set(kk,t)}return t};
  const startStreet=(g,st,live,k)=>{const o=order(g,st,live);return {st,live,k,cs:new Array(g.L).fill(0),bets:0,toAct:o,ord:o,acted:0}};
  function key_(g,s,x){const [e,mb,ob]=facts(g,s.st,s.live,x);const n=s.ord.length,t=s.ord.indexOf(x),pos=t===0?0:t===n-1?2:1;
    return (((((((s.st-4)*EQB+e)*4+mb)*4+ob)*3+pos)*2+(n>2?1:0))*5*2+s.bets*2+(s.acted>>x&1))*8+(g.aggX===x?4:0)+(g.aggX>=0&&g.aggX!==x&&(s.live>>g.aggX&1)?2:0)+(g.b3>=2?1:0)}
  const acts=(s,x)=>s.cs[x]===s.bets?['check','bet']:s.bets<4?['fold','call','raise']:['fold','call'];
  function step(g,s,x,a){
    const B=s.st===4?1:2,n={...s,k:s.k.slice(),cs:s.cs.slice(),toAct:s.toAct.slice(1),acted:s.acted|(1<<x)};
    if(a==='fold')n.live=s.live&~(1<<x);
    else if(a==='call'){n.k[x]+=(s.bets-s.cs[x])*B;n.cs[x]=s.bets}
    else if(a==='bet'||a==='raise'){n.bets=s.bets+1;n.k[x]+=(n.bets-s.cs[x])*B;n.cs[x]=n.bets;
      const t=s.ord.indexOf(x);n.toAct=[];for(let d=1;d<s.ord.length;d++){const y=s.ord[(t+d)%s.ord.length];if(n.live>>y&1)n.toAct.push(y)}}
    return n;
  }
  function payoff(g,s,x){ // net later-street chips for x (3rd-street money is sunk)
    const total=g.pot3+s.k.reduce((p,q)=>p+q,0);
    if(!(s.live>>x&1))return -s.k[x];
    if(pc(s.live)===1)return total-s.k[x];
    const ks=[];let m=Infinity;for(let y=0;y<g.L;y++)if(s.live>>y&1){const kk=key(g.own[y][4]);ks.push([y,kk]);if(kk<m)m=kk}
    const w=ks.filter(z=>z[1]===m);return (w.some(z=>z[0]===x)?total/w.length:0)-s.k[x];
  }
  // advance: if betting round over, go to next street or showdown. returns null if terminal.
  function norm(g,s){
    while(s.toAct.length&&!(s.live>>s.toAct[0]&1))s={...s,toAct:s.toAct.slice(1)};
    if(pc(s.live)===1)return null;
    if(s.toAct.length)return s;
    if(s.st===7)return null;
    return startStreet(g,s.st+1,s.live,s.k);
  }
  const strat=(t,n)=>{const pr=new Float64Array(n);let z=0;for(let i=0;i<n;i++){pr[i]=Math.max(t.reg[i],0);z+=pr[i]}for(let i=0;i<n;i++)pr[i]=z>0?pr[i]/z:1/n;return pr};
  function walk(g,s,trav,it){
    const n0=norm(g,s);if(!n0)return payoff(g,s,trav);s=n0;
    const x=s.toAct[0],A=acts(s,x),t=getT(key_(g,s,x),A.length),pr=strat(t,A.length);
    if(x===trav){const v=new Float64Array(A.length);let ev=0;
      for(let i=0;i<A.length;i++){v[i]=walk(g,step(g,s,x,A[i]),trav,it);ev+=pr[i]*v[i]}
      for(let i=0;i<A.length;i++)t.reg[i]=Math.max(t.reg[i]+v[i]-ev,0);return ev}
    for(let i=0;i<A.length;i++)t.sum[i]+=pr[i]*it;
    let u=Math.random(),i=0;for(;i<A.length-1;i++){u-=pr[i];if(u<0)break}
    return walk(g,step(g,s,x,A[i]),trav,it);
  }
  function solveOne(start,it){const g=setup(start.deal,start.alive,start.pot3,start.deal.rest,start.ctx);const L=g.L;
    const s0=startStreet(g,4,(1<<L)-1,new Array(L).fill(0));for(let tr=0;tr<L;tr++)walk(g,s0,tr,it)}
  // play with a fixed average-strategy table: returns {k,sh} in the same shape as mccfr.js rollout
  function play(avg,deal,alive,pot3,rest,ctx){const g=setup(deal,alive,pot3,rest,ctx);let s=startStreet(g,4,(1<<g.L)-1,new Array(g.L).fill(0));
    for(;;){const n=norm(g,s);if(!n)break;s=n;const x=s.toAct[0],A=acts(s,x),e=avg.get(key_(g,s,x));let i;
      if(e){const z=e.reduce((p,q)=>p+q,0);let u=Math.random()*z;for(i=0;i<A.length-1;i++){u-=e[i];if(u<0)break}}else i=A[0]==='check'?0:1;
      s=step(g,s,x,A[i])}
    const total=g.pot3+s.k.reduce((p,q)=>p+q,0),sh=new Array(g.L).fill(0);
    for(let x=0;x<g.L;x++)sh[x]=(payoff(g,s,x)+s.k[x])/total;
    return {k:s.k,sh};
  }
  return {tables,solveOne,play,key_};
}
function policyFromFile(files){const fs=require('fs');const T=new Map();
  for(const f of files.split(',')){const j=JSON.parse(fs.readFileSync(f));for(const k in j.o){const e=T.get(+k);if(!e)T.set(+k,j.o[k][0].slice());else j.o[k][0].forEach((x,i)=>e[i]+=x)}}
  const L=makeLate();return (deal,alive,pot3,rest,ctx)=>L.play(T,deal,alive,pot3,rest,ctx)}
module.exports={makeLate,policyFromFile,EQB};
if(require.main===module){
  const fs=require('fs');const {makeGame,loadAvg}=require('./mccfr.js');
  const third=process.argv[2],iters=+process.argv[3],st=process.argv[4]==='cash'?{a:.1,b:1/3}:{a:.25,b:.25},out=process.argv[5];
  const avg=loadAvg(third);const G=makeGame(7,st);const L=makeLate();const t0=Date.now();
  const save=()=>{const o={};for(const [k,t] of L.tables)o[k]=[Array.from(t.sum),Array.from(t.reg)];fs.writeFileSync(out,JSON.stringify({st,iters,o}))};
  for(let it=1;it<=iters;it++){L.solveOne(G.sample3(avg),it);
    if(it%10000===0&&it<=200000){const k=it/10000,d=k/(k+1);for(const t of L.tables.values())for(let i=0;i<t.reg.length;i++){t.reg[i]*=d;t.sum[i]*=d}}
    if(it%Math.max(1,Math.floor(iters/10))===0){console.error(`${it} iters ${((Date.now()-t0)/1000).toFixed(0)}s infosets ${L.tables.size} memo ${memo.size}`);save()}}
  save();
}
