// Fixed-limit river (7th street) solver: heads-up, CFR+ over full hand ranges, with exploitability.
// Player 0 acts first. Bet = 1 big bet, cap = 4 bets. Pot P already in the middle.
// Inputs: n0, n1 hand classes; W[i][j] joint weight; S[i][j] = showdown share of player 0 (1, .5, 0).
function buildTree(cap=4){
  let id=0;const nodes=[];
  function mk(pl,c0,c1,bets,checked,hist){
    const nd={id:id++,pl,c0,c1,bets,hist,acts:[],kids:[]};nodes.push(nd);
    const out=c0!==c1,cOwn=pl?c1:c0,cOpp=pl?c0:c1;
    const term=(t,a,b,h)=>({term:t,c0:a,c1:b,hist:h});
    const add=(name,child)=>{nd.acts.push(name);nd.kids.push(child)};
    if(!out){
      add('check',checked||pl===1?term('sd',c0,c1,hist+'k'):mk(1,c0,c1,bets,true,hist+'k'));
      if(bets<cap){const n0=pl?c0:c0+1,n1=pl?c1+1:c1;add('bet',mk(1-pl,n0,n1,bets+1,checked,hist+'b'))}
    }else{
      add('fold',term(pl?'f1':'f0',c0,c1,hist+'f'));
      add('call',term('sd',Math.max(c0,c1),Math.max(c0,c1),hist+'c'));
      if(bets<cap){const t=cOpp+1;add('raise',mk(1-pl,pl?c0:t,pl?t:c1,bets+1,checked,hist+'r'))}
    }
    return nd;
  }
  const root=mk(0,0,0,0,false,'');return {root,nodes};
}
function solve(G,{P,iters=2000,cap=4}){
  const {n0,n1,W,S}=G,{root,nodes}=buildTree(cap),ns=[n0,n1];
  for(const nd of nodes){const n=ns[nd.pl],k=nd.acts.length;nd.reg=Array.from({length:n},()=>new Float64Array(k));nd.sum=Array.from({length:n},()=>new Float64Array(k))}
  const tv=(t,r0,r1,v0,v1)=>{ // terminal values: v0[i]=sum_j W r1 u0 ; v1[j]=sum_i W r0 u1
    const pot=P+t.c0+t.c1;
    for(let i=0;i<n0;i++){const Wi=W[i],Si=S[i];let s=0;const a=r0[i];
      for(let j=0;j<n1;j++){const w=Wi[j];if(!w)continue;
        let u0;if(t.term==='f0')u0=-t.c0;else if(t.term==='f1')u0=P+t.c1;else u0=pot*Si[j]-t.c0;
        s+=w*r1[j]*u0;v1[j]+=w*a*(P-u0);}
      v0[i]=s;}
  };
  const strat=(nd,i,avg)=>{const g=avg?nd.sum[i]:nd.reg[i],k=g.length,p=new Float64Array(k);let s=0;for(let a=0;a<k;a++){p[a]=Math.max(g[a],0);s+=p[a]}for(let a=0;a<k;a++)p[a]=s>0?p[a]/s:1/k;return p};
  // walk: mode 'cfr' (update), or {br:pl} best response for pl vs avg strategy of other
  function walk(nd,r0,r1,mode,it){
    const v0=new Float64Array(n0),v1=new Float64Array(n1);
    if(nd.term){tv(nd,r0,r1,v0,v1);return [v0,v1]}
    const pl=nd.pl,n=ns[pl],k=nd.acts.length,sig=[];
    for(let i=0;i<n;i++)sig.push(mode==='cfr'?strat(nd,i,false):strat(nd,i,true));
    const kv=[];
    for(let a=0;a<k;a++){
      const rr=Float64Array.from(pl?r1:r0,(x,i)=>x*sig[i][a]);
      const res=pl?walk(nd.kids[a],r0,rr,mode,it):walk(nd.kids[a],rr,r1,mode,it);kv.push(res);
    }
    const vo=pl?v1:v0,vx=pl?v0:v1;
    const isBR=mode!=='cfr'&&mode.br===pl;
    for(let i=0;i<n;i++){let s=0;
      if(isBR){s=-Infinity;for(let a=0;a<k;a++)s=Math.max(s,kv[a][pl][i])}
      else for(let a=0;a<k;a++)s+=sig[i][a]*kv[a][pl][i];
      vo[i]=s;
      if(mode==='cfr'){const own=(pl?r1:r0)[i];for(let a=0;a<k;a++){nd.reg[i][a]=Math.max(nd.reg[i][a]+kv[a][pl][i]-s,0);nd.sum[i][a]+=it*own*sig[i][a]}}
    }
    for(let a=0;a<k;a++){const o=kv[a][1-pl];for(let i=0;i<o.length;i++)vx[i]+=o[i]}
    return [v0,v1];
  }
  const ones=n=>new Float64Array(n).fill(1);let tw=0;for(const r of W)for(const w of r)tw+=w;
  const exploit=()=>{const b0=walk(root,ones(n0),ones(n1),{br:0}),b1=walk(root,ones(n0),ones(n1),{br:1});
    const s=a=>a.reduce((x,y)=>x+y,0);const BR0=s(b0[0])/tw,BR1=s(b1[1])/tw;return {BR0,BR1,expl:(BR0+BR1-P)/2}};
  const log=[];
  for(let it=1;it<=iters;it++){
    // alternate: update both via one simultaneous pass
    walk(root,ones(n0),ones(n1),'cfr',it);
    if([10,30,100,300,1000,3000,10000].includes(it)||it===iters)log.push([it,exploit().expl]);
  }
  const avg=(nd,i)=>strat(nd,i,true);
  const value=(()=>{const r=walk(root,ones(n0),ones(n1),{br:-1});return r[0].reduce((x,y)=>x+y,0)/tw})();
  return {root,nodes,avg,log,exploit:exploit(),value,tw};
}
module.exports={buildTree,solve};
