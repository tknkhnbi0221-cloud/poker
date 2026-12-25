// N-player Razz 3rd street, external-sampling MCCFR with an abstracted information set.
// Later streets (4th-7th) are played out once per terminal by a fixed, information-limited policy (as in leaf_sim.js).
// Info set = own door, own two hole cards (rank class), number of low doors (<=7) still to act behind (0/1/2+),
//            bring-in door bucket, bet level, callers at this level (0/1/2+), aggressor door bucket, am-I-the-BI, already-in.
// Usage: node mccfr.js <N players> <iterations> <tour|cash> <out.json> [seed-ish]
const {key}=require('./razzsim.js');
const classes=[];for(let x=1;x<=13;x++)for(let y=x;y<=13;y++)classes.push([x,y]);
const cidx=new Map(classes.map((c,i)=>[c[0]*14+c[1],i]));
const rnd=k=>Math.floor(Math.random()*k);
const LEAF_R=+(process.env.LEAF_R||1),DISC=process.env.DISC==='1';
const POL={BET_T:.55,RAISE_T:.65,CALL_M:.06,roll:12};
let memo=new Map();
function qEst(own,oppBoard,left){ // own cards vs one opponent's visible board + random hidden, both get `left` more
  const k=own.slice().sort((a,b)=>a-b).join(',')+'|'+oppBoard.slice().sort((a,b)=>a-b).join(',')+'|'+left;
  let v=memo.get(k);if(v!==undefined)return v;
  const c=new Array(14).fill(4);c[0]=0;for(const r of own)c[r]--;for(const r of oppBoard)c[r]--;
  const deck=[];for(let r=1;r<=13;r++)for(let m=0;m<c[r];m++)deck.push(r);
  const oppNeed=7-oppBoard.length,need=left+oppNeed;let s=0;
  for(let t=0;t<POL.roll;t++){for(let m=0;m<need;m++){const z=m+rnd(deck.length-m),tmp=deck[m];deck[m]=deck[z];deck[z]=tmp}
    const a=key(own.concat(deck.slice(0,left))),b=key(oppBoard.concat(deck.slice(left,need)));s+=a<b?1:a===b?.5:0}
  v=s/POL.roll;if(memo.size>4e6)memo=new Map();memo.set(k,v);return v;
}
// play 4th-7th among `alive` players; returns later contributions k[] and winners shares sh[]
function rollout(deal,alive,pot3,rest){
  const own=alive.map(p=>[deal.door[p],...deal.hole[p]]),board=alive.map(p=>[deal.door[p]]);
  const k=alive.map(()=>0);let live=alive.map(()=>true),ri=0;
  for(let st=4;st<=7;st++){
    for(let x=0;x<alive.length;x++)if(live[x]){const c=rest[ri++];own[x].push(c);if(st<7)board[x].push(c)}
    const L=alive.length,idx=[...Array(L).keys()].filter(x=>live[x]);if(idx.length<2)break;
    const left=7-st;
    const q=idx.map(x=>{let best=null,bk=Infinity;for(const y of idx)if(y!==x){const kb=key(board[y].concat(Array(7-board[y].length).fill(13)));if(kb<bk){bk=kb;best=y}}return qEst(own[x],board[best],left)});
    let li=0;for(let t=1;t<idx.length;t++)if(q[t]>q[li])li=t;
    if(q[li]<POL.BET_T)continue;
    const B=st===4?1:2;let pot=pot3+k.reduce((x,y)=>x+y,0);let level=B,raised=false;
    k[idx[li]]+=B;pot+=B;
    for(let t=0;t<idx.length;t++){if(t===li)continue;const x=idx[t];
      if(!raised&&q[t]>=POL.RAISE_T){raised=true;level=2*B;k[x]+=2*B;pot+=2*B}
      else if(q[t]>=B/(pot+B)+(st<7?POL.CALL_M:0)){k[x]+=level;pot+=level}
      else live[x]=false;}
    if(raised){k[idx[li]]+=B}
    // players who called the first level before a raise: call the raise too (simplification)
    if(raised)for(let t=0;t<idx.length;t++){const x=idx[t];if(live[x]&&k[x]<k[idx[li]]){k[x]=k[idx[li]]}}
  }
  const sh=alive.map(()=>0),idx=[...alive.keys()].filter(x=>live[x]);
  if(idx.length===1)sh[idx[0]]=1;else{const ks=idx.map(x=>key(own[x])),m=Math.min(...ks),w=idx.filter((x,t)=>ks[t]===m);for(const x of w)sh[x]=1/w.length}
  return {k,sh};
}
function makeGame(N,{a,b},opts={}){
  const tables=new Map();
  const getT=(kk,n)=>{let t=tables.get(kk);if(!t){t={reg:new Float64Array(n),sum:new Float64Array(n)};tables.set(kk,t)}return t};
  const db=d=>d<=5?0:d<=8?1:2;
  function infoKey(s,p){
    const dl=s.deal;let behind=0;
    for(const q of s.toAct)if(q!==p&&q!==s.bi&&dl.door[q]<=7)behind++;
    const c=classes[cidx.get(Math.min(...dl.hole[p])*14+Math.max(...dl.hole[p]))];
    const h=cidx.get(c[0]*14+c[1]);
    return ((((((((dl.door[p]*91+h)*3+Math.min(behind,2))*3+db(dl.door[s.bi]))*5+s.bets)*3+Math.min(s.callers,2))*3+(s.bets?db(dl.door[s.agg]):0))*2+(p===s.bi?1:0))*2+(s.c[p]>(p===s.bi?b:0)?1:0));
  }
  function deal(){const d=[];for(let r=1;r<=13;r++)for(let m=0;m<4;m++)d.push(r);
    for(let m=0;m<3*N+4*N;m++){const z=m+rnd(d.length-m),t=d[m];d[m]=d[z];d[z]=t}
    const door=[],hole=[];for(let p=0;p<N;p++){door.push(d[3*p]);hole.push([d[3*p+1],d[3*p+2]])}
    let hi=-1,bi=[];for(let p=0;p<N;p++){if(door[p]>hi){hi=door[p];bi=[p]}else if(door[p]===hi)bi.push(p)}
    return {door,hole,bi:bi[rnd(bi.length)],rest:d.slice(3*N)};}
  function utilities(s){ // terminal
    const alive=[...Array(N).keys()].filter(p=>s.active[p]);const pot3=N*a+s.c.reduce((x,y)=>x+y,0);
    const u=s.c.map(x=>-a-x);
    if(alive.length===1){u[alive[0]]+=pot3;return u}
    // average LEAF_R later-street simulations (fresh shuffles of the undealt cards) to cut variance
    const rest=s.deal.rest.slice();
    for(let r=0;r<LEAF_R;r++){
      if(r>0)for(let m=0;m<4*alive.length;m++){const z=m+rnd(rest.length-m),t=rest[m];rest[m]=rest[z];rest[z]=t}
      const {k,sh}=opts.late?opts.late(s.deal,alive,pot3,rest,{agg:s.agg,bets:s.bets}):rollout(s.deal,alive,pot3,rest);const total=pot3+k.reduce((x,y)=>x+y,0);
      alive.forEach((p,x)=>{u[p]+=(sh[x]*total-k[x])/LEAF_R});}
    return u;
  }
  function acts(s){return s.bets===0?['fold','complete']:s.bets<4?['fold','call','raise']:['fold','call']}
  function step(s,p,act){ // returns new state
    const n={...s,c:s.c.slice(),active:s.active.slice(),toAct:s.toAct.filter(q=>q!==p)};
    if(act==='fold')n.active[p]=false;
    else if(act==='call'){n.c[p]=s.bets;n.callers=s.callers+1}
    else{n.bets=s.bets+1;n.c[p]=n.bets;n.agg=p;n.callers=0;n.toAct=[];for(let d=1;d<N;d++){const q=(p+d)%N;if(n.active[q])n.toAct.push(q)}}
    return n;
  }
  const done=s=>s.active.filter(Boolean).length===1||s.toAct.length===0;
  function walk(s,trav,it){
    if(done(s))return utilities(s)[trav];
    const p=s.toAct[0],A=acts(s),t=getT(infoKey(s,p)*1+0,A.length);
    const pr=new Float64Array(A.length);let z=0;for(let i=0;i<A.length;i++){pr[i]=Math.max(t.reg[i],0);z+=pr[i]}for(let i=0;i<A.length;i++)pr[i]=z>0?pr[i]/z:1/A.length;
    if(p===trav){const v=A.map(a=>walk(step(s,p,a),trav,it));let ev=0;for(let i=0;i<A.length;i++)ev+=pr[i]*v[i];
      for(let i=0;i<A.length;i++)t.reg[i]=Math.max(t.reg[i]+v[i]-ev,0);return ev}
    for(let i=0;i<A.length;i++)t.sum[i]+=pr[i]*it;
    let u=Math.random(),i=0;for(;i<A.length-1;i++){u-=pr[i];if(u<0)break}
    return walk(step(s,p,A[i]),trav,it);
  }
  function iterate(it){
    const dl=deal(),c=new Array(N).fill(0);c[dl.bi]=b;
    const toAct=[];for(let d=1;d<=N;d++)toAct.push((dl.bi+d)%N);
    const s0={deal:dl,c,active:new Array(N).fill(true),toAct,bets:0,callers:0,agg:-1,bi:dl.bi};
    for(let trav=0;trav<N;trav++)walk(s0,trav,it);
  }
  function sample3(avg){ // play 3rd street with fixed average strategy; returns a start state for the later streets
    for(;;){const dl=deal(),c=new Array(N).fill(0);c[dl.bi]=b;
      const toAct=[];for(let d=1;d<=N;d++)toAct.push((dl.bi+d)%N);
      let s={deal:dl,c,active:new Array(N).fill(true),toAct,bets:0,callers:0,agg:-1,bi:dl.bi};
      while(!done(s)){const p=s.toAct[0],A=acts(s),e=avg.get(infoKey(s,p));let i=0;
        if(e){const z=e.reduce((x,y)=>x+y,0);let u=Math.random()*z;for(;i<A.length-1;i++){u-=e[i];if(u<0)break}}else i=A.length>2?1:0;
        s=step(s,p,A[i])}
      const alive=[...Array(N).keys()].filter(p=>s.active[p]);if(alive.length<2)continue;
      return {deal:dl,alive,pot3:N*a+s.c.reduce((x,y)=>x+y,0),ctx:{agg:s.agg,bets:s.bets}}}
  }
  return {iterate,tables,sample3,infoKeyParts:{classes}};
}
function loadAvg(files){const fs=require('fs');const T=new Map();
  for(const f of files.split(',')){const j=JSON.parse(fs.readFileSync(f));for(const k in j.o){const e=T.get(+k);if(!e)T.set(+k,j.o[k][0].slice());else j.o[k][0].forEach((x,i)=>e[i]+=x)}}return T}
module.exports={makeGame,classes,loadAvg};
if(require.main===module){
  const fs=require('fs');const N=+process.argv[2],iters=+process.argv[3],st=process.argv[4]==='cash'?{a:.1,b:1/3}:{a:.25,b:.25},out=process.argv[5];
  let opts={};if(process.env.LATE){const L=require('./late.js');opts.late=L.policyFromFile(process.env.LATE)}
  const g=makeGame(N,st,opts);const t0=Date.now();
  const save=()=>{const o={};for(const [k,t] of g.tables)o[k]=[Array.from(t.sum),Array.from(t.reg)];fs.writeFileSync(out,JSON.stringify({N,st,iters,o}))};
  for(let it=1;it<=iters;it++){g.iterate(it);
    // Pluribus-style linear discounting of early iterations: every 10k iterations up to 200k, scale regrets and sums by k/(k+1)
    if(DISC&&it%10000===0&&it<=200000){const k=it/10000,d=k/(k+1);for(const t of g.tables.values()){for(let i=0;i<t.reg.length;i++){t.reg[i]*=d;t.sum[i]*=d}}}if(it%Math.max(1,Math.floor(iters/10))===0){console.error(`${it} iters ${((Date.now()-t0)/1000).toFixed(0)}s infosets ${g.tables.size} memo ${memo.size}`);save()}}
  save();
}
