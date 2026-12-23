// Razz 3rd street, 3 players: opener (P0, first in), one player behind (P1), bring-in (P2, acts last).
// Hole-card classes: ranks A..9 and X (= any of T-K, pooled) -> 55 classes per player.
// Leaf (hand continues to 4th): equity from Monte Carlo of the actual remaining players (folded hole cards are dead),
// then sharpened by g and the non-lowest doors keep r (same idea as leaf.js).
// Solved with 3-player CFR+ (no Nash guarantee for 3 players; we report each player's best-response gain instead).
const {key}=require('./razzsim.js');
const SYM=['','A','2','3','4','5','6','7','8','9','X'];
const classes=[];for(let x=1;x<=10;x++)for(let y=x;y<=10;y++)classes.push([x,y]);const n=classes.length;
const rnd=k=>Math.floor(Math.random()*k);
function poolCounts(doors){const c=new Array(11).fill(0);for(let r=1;r<=9;r++)c[r]=4;c[10]=16;for(const d of doors)c[Math.min(d,10)]--;return c}
const wPair=(c,[x,y])=>x===y?c[x]*(c[x]-1)/2:c[x]*c[y];
function build(doors,trials){
  const N3=n*n*n,W=new Float64Array(N3),EQ=new Float32Array(N3*6); // [3-way s0,s1,s2, hu01(P0), hu02(P0), hu12(P1)]
  const conc=new Array(14).fill(4);conc[0]=0;for(const d of doors)conc[d]--;
  const cmp=(a,b)=>a<b?1:a===b?.5:0;
  for(let i=0;i<n;i++){const c0=poolCounts(doors),w0=wPair(c0,classes[i]);if(w0<=0)continue;const c1=c0.slice();for(const r of classes[i])c1[r]--;
   for(let j=0;j<n;j++){const w1=wPair(c1,classes[j]);if(w1<=0)continue;const c2=c1.slice();for(const r of classes[j])c2[r]--;
    for(let k=0;k<n;k++){const w2=wPair(c2,classes[k]);if(w2<=0)continue;const t=(i*n+j)*n+k;W[t]=w0*w1*w2;
     const acc=new Float64Array(6);
     for(let s=0;s<trials;s++){
       const cc=conc.slice(),pick=r=>{if(r<10){cc[r]--;return r}let tot=cc[10]+cc[11]+cc[12]+cc[13],u=rnd(tot);for(let q=10;q<=13;q++){if(u<cc[q]){cc[q]--;return q}u-=cc[q]}};
       const h=[classes[i],classes[j],classes[k]].map(p=>p.map(pick));
       const deck=[];for(let r=1;r<=13;r++)for(let m=0;m<cc[r];m++)deck.push(r);
       for(let m=0;m<12;m++){const z=m+rnd(deck.length-m),tmp=deck[m];deck[m]=deck[z];deck[z]=tmp}
       const K=[0,1,2].map(p=>key([doors[p],...h[p],deck[4*p],deck[4*p+1],deck[4*p+2],deck[4*p+3]]));
       const best=Math.min(...K),nb=K.filter(x=>x===best).length;for(let p=0;p<3;p++)if(K[p]===best)acc[p]+=1/nb;
       acc[3]+=cmp(K[0],K[1]);acc[4]+=cmp(K[0],K[2]);acc[5]+=cmp(K[1],K[2]);}
     for(let q=0;q<6;q++)EQ[t*6+q]=acc[q]/trials;}}}
  return {W,EQ};
}
// generic N-player limit betting tree for one round
function tree({b,cap=4,S=1}){
  function node(p,c,active,toAct,bets){
    const maxc=Math.max(...c),nd={pl:p,acts:[],kids:[]};const add=(a,k)=>{nd.acts.push(a);nd.kids.push(k)};
    const next=(c2,act2,todo2,bets2)=>{const alive=[0,1,2].filter(q=>act2[q]);
      if(alive.length===1)return {term:true,c:c2,active:act2};
      if(todo2.length===0)return {term:true,c:c2,active:act2,leaf:true};
      return node(todo2[0],c2,act2,todo2,bets2)};
    const rest=toAct.filter(q=>q!==p);
    if(maxc>c[p]){const a2=active.slice();a2[p]=false;add('fold',next(c,a2,rest,bets))}
    {const c2=c.slice();c2[p]=maxc;add(maxc>c[p]?'call':'check',next(c2,active,rest,bets))}
    if(bets<cap){const c2=c.slice();c2[p]=(bets+1)*S;const order=[1,2,0].map(d=>(p+d)%3).filter(q=>active[q]&&q!==p);add(bets===0?'complete':'raise',next(c2,active,order,bets+1))}
    return nd;
  }
  // opener: fold or complete only (no limp)
  const root={pl:0,acts:['fold','complete'],kids:[{term:true,c:[0,0,b],active:[false,true,true],p0fold:true},null]};
  root.kids[1]=node(1,[1,0,b],[true,true,true],[1,2],1);
  return root;
}
function solve({doors,M,a=.25,b=.25,g=1.3,r=.9,iters=400}){
  const D=4*a; // 4 other players folded before
  const root=tree({b}),nodes=[],terms=[];
  (function col(nd){if(nd.term){terms.push(nd);return}nodes.push(nd);nd.kids.forEach(col)})(root);
  for(const nd of nodes){nd.reg=Array.from({length:n},()=>new Float64Array(nd.acts.length));nd.sum=Array.from({length:n},()=>new Float64Array(nd.acts.length))}
  const {W,EQ}=M;
  // per terminal: utility of each player for triple t
  for(const t of terms){
    const alive=[0,1,2].filter(q=>t.active[q]),pot=3*a+D+t.c[0]+t.c[1]+t.c[2];
    const lowDoor=Math.min(...alive.map(q=>doors[q]));
    t.u=(tt)=>{const out=[0,0,0];
      if(t.p0fold){out[0]=-a;return out}
      let sh=[0,0,0];
      if(alive.length===1)sh[alive[0]]=1;
      else{let e;if(alive.length===3)e=[EQ[tt*6],EQ[tt*6+1],EQ[tt*6+2]];
        else{const [x,y]=alive,q=x===0&&y===1?3:x===0?4:5,v=EQ[tt*6+q];e=[0,0,0];e[x]=v;e[y]=1-v}
        let z=0;for(const q of alive){sh[q]=e[q]**g*(doors[q]===lowDoor?1:r);z+=sh[q]}
        for(const q of alive)sh[q]=z>0?sh[q]/z:1/alive.length}
      for(let q=0;q<3;q++)out[q]=sh[q]*pot-a-t.c[q];return out};
  }
  const strat=(nd,i,avg)=>{const s=avg?nd.sum[i]:nd.reg[i],k=s.length,p=new Float64Array(k);let z=0;for(let a=0;a<k;a++){p[a]=Math.max(s[a],0);z+=p[a]}for(let a=0;a<k;a++)p[a]=z>0?p[a]/z:1/k;return p};
  // cache terminal utilities
  for(const t of terms){t.U=[new Float32Array(n**3),new Float32Array(n**3),new Float32Array(n**3)];for(let tt=0;tt<n**3;tt++){if(!W[tt])continue;const u=t.u(tt);for(let q=0;q<3;q++)t.U[q][tt]=u[q]}}
  function walk(nd,R,mode,it){
    const V=[new Float64Array(n),new Float64Array(n),new Float64Array(n)];
    if(nd.term){const [r0,r1,r2]=R,[U0,U1,U2]=nd.U;
      for(let i=0;i<n;i++)for(let j=0;j<n;j++){const b=(i*n+j)*n;for(let k=0;k<n;k++){const w=W[b+k];if(!w)continue;
        V[0][i]+=w*r1[j]*r2[k]*U0[b+k];V[1][j]+=w*r0[i]*r2[k]*U1[b+k];V[2][k]+=w*r0[i]*r1[j]*U2[b+k]}}
      return V}
    const p=nd.pl,k=nd.acts.length,avg=mode!=='cfr',sig=[];for(let i=0;i<n;i++)sig.push(strat(nd,i,avg));
    const kv=[];for(let a=0;a<k;a++){const R2=R.slice();R2[p]=Float64Array.from(R[p],(x,i)=>x*sig[i][a]);kv.push(walk(nd.kids[a],R2,mode,it))}
    const isBR=avg&&mode.br===p;
    for(let i=0;i<n;i++){let s=0;if(isBR){s=-Infinity;for(let a=0;a<k;a++)s=Math.max(s,kv[a][p][i])}else for(let a=0;a<k;a++)s+=sig[i][a]*kv[a][p][i];V[p][i]=s;
      if(mode==='cfr'){for(let a=0;a<k;a++){nd.reg[i][a]=Math.max(nd.reg[i][a]+kv[a][p][i]-s,0);nd.sum[i][a]+=it*R[p][i]*sig[i][a]}}}
    for(let q=0;q<3;q++)if(q!==p)for(let a=0;a<k;a++)for(let i=0;i<n;i++)V[q][i]+=kv[a][q][i];
    return V;
  }
  const ones=()=>[0,1,2].map(()=>new Float64Array(n).fill(1));let tw=0;for(const w of W)tw+=w;const sum=a=>a.reduce((x,y)=>x+y,0);
  const gains=()=>{const v=walk(root,ones(),{br:-1});return [0,1,2].map(p=>(sum(walk(root,ones(),{br:p})[p])-sum(v[p]))/tw)};
  const log=[];for(let it=1;it<=iters;it++){walk(root,ones(),'cfr',it);if([25,100,iters].includes(it))log.push([it,gains()])}
  return {root,avg:(nd,i)=>strat(nd,i,true),log,pot:3*a+D+b,nTerms:terms.length,nNodes:nodes.length};
}
module.exports={classes,SYM,build,tree,solve};
