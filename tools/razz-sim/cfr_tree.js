// Generic heads-up CFR+ solver over a game tree with full hand ranges, plus exploitability.
// tree node: {pl, acts:[names], kids:[nodes]} ; terminal: {term:true, ...}
// G: {n0, n1, W (n0 x n1 joint weights)}; util(t) -> Float64Array(n0*n1) of player-0 utility at terminal t.
// Constant-sum: u1 = K - u0.
function solveTree(root,G,util,K,{iters=2000,logAt=[10,30,100,300,1000,3000]}={}){
  const {n0,n1,W}=G,ns=[n0,n1],nodes=[];
  (function collect(nd){if(nd.term){nd.U=util(nd);return}nodes.push(nd);nd.kids.forEach(collect)})(root);
  for(const nd of nodes){const k=nd.acts.length,n=ns[nd.pl];nd.reg=Array.from({length:n},()=>new Float64Array(k));nd.sum=Array.from({length:n},()=>new Float64Array(k))}
  const strat=(nd,i,avg)=>{const g=avg?nd.sum[i]:nd.reg[i],k=g.length,p=new Float64Array(k);let s=0;for(let a=0;a<k;a++){p[a]=Math.max(g[a],0);s+=p[a]}for(let a=0;a<k;a++)p[a]=s>0?p[a]/s:1/k;return p};
  function walk(nd,r0,r1,mode,it){
    const v0=new Float64Array(n0),v1=new Float64Array(n1);
    if(nd.term){const U=nd.U;for(let i=0;i<n0;i++){const Wi=W[i],o=i*n1;let s=0;for(let j=0;j<n1;j++){const w=Wi[j];if(!w)continue;const u=U[o+j];s+=w*r1[j]*u;v1[j]+=w*r0[i]*(K-u)}v0[i]=s}return [v0,v1]}
    const pl=nd.pl,n=ns[pl],k=nd.acts.length,avg=mode!=='cfr',sig=[];for(let i=0;i<n;i++)sig.push(strat(nd,i,avg));
    const kv=[];for(let a=0;a<k;a++){const rr=Float64Array.from(pl?r1:r0,(x,i)=>x*sig[i][a]);kv.push(pl?walk(nd.kids[a],r0,rr,mode,it):walk(nd.kids[a],rr,r1,mode,it))}
    const vo=pl?v1:v0,vx=pl?v0:v1,isBR=avg&&mode.br===pl;
    for(let i=0;i<n;i++){let s=0;if(isBR){s=-Infinity;for(let a=0;a<k;a++)s=Math.max(s,kv[a][pl][i])}else for(let a=0;a<k;a++)s+=sig[i][a]*kv[a][pl][i];vo[i]=s;
      if(mode==='cfr'){const own=(pl?r1:r0)[i];for(let a=0;a<k;a++){nd.reg[i][a]=Math.max(nd.reg[i][a]+kv[a][pl][i]-s,0);nd.sum[i][a]+=it*own*sig[i][a]}}}
    for(let a=0;a<k;a++){const o=kv[a][1-pl];for(let i=0;i<o.length;i++)vx[i]+=o[i]}
    return [v0,v1];
  }
  const ones=n=>new Float64Array(n).fill(1);let tw=0;for(const r of W)for(const w of r)tw+=w;
  const sum=a=>a.reduce((x,y)=>x+y,0);
  const exploit=()=>{const b0=walk(root,ones(n0),ones(n1),{br:0}),b1=walk(root,ones(n0),ones(n1),{br:1});return (sum(b0[0])/tw+sum(b1[1])/tw-K)/2};
  const log=[];for(let it=1;it<=iters;it++){walk(root,ones(n0),ones(n1),'cfr',it);if(logAt.includes(it)||it===iters)log.push([it,exploit()])}
  const value=sum(walk(root,ones(n0),ones(n1),{br:-1})[0])/tw;
  return {root,avg:(nd,i)=>strat(nd,i,true),log,value,tw};
}
module.exports={solveTree};
